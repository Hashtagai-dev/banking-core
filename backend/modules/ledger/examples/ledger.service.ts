import { randomUUID } from 'node:crypto';

import type { Sql } from '../../../shared/db.js';
import { LedgerError, type PostedTransaction, type PostingRequest } from '../contracts/ledger.types.js';

/**
 * Posts a balanced transaction. Everything happens in one DB transaction:
 * lock → check → insert entries → update cached balances → outbox.
 */
export class LedgerService {
  constructor(private readonly sql: Sql) {}

  async post(request: PostingRequest): Promise<PostedTransaction> {
    assertBalanced(request);

    return this.sql.begin(async (sql) => {
      // Already posted with this key: return it (idempotent at ledger level too).
      const [existing] = await sql`
        SELECT id, status, booked_at FROM transactions WHERE idempotency_key = ${request.idempotencyKey}`;
      if (existing) return { id: existing.id, status: existing.status, bookedAt: existing.booked_at };

      // Lock customer accounts in ascending id order: no deadlocks, no double spend.
      // System accounts (fee income, clearing) are hot: they are read without a lock and their
      // balance is not cached, so they never become a bottleneck (ADR 003).
      const ids = [...new Set(request.lines.map((line) => line.accountId))].sort();
      const customer = await sql`
        SELECT id, currency, normal_balance, posted_balance, is_system, allow_negative, frozen
        FROM ledger_accounts WHERE id = ANY(${ids}) AND NOT is_system ORDER BY id FOR UPDATE`;
      const system = await sql`
        SELECT id, currency, normal_balance, posted_balance, is_system, allow_negative, frozen
        FROM ledger_accounts WHERE id = ANY(${ids}) AND is_system`;
      const accounts = [...customer, ...system];
      if (accounts.length !== ids.length) throw new Error('Unknown ledger account');

      const byId = new Map(accounts.map((account: any) => [account.id, account]));
      const deltas = new Map<string, bigint>();

      for (const line of request.lines) {
        const account: any = byId.get(line.accountId);
        if (account.currency !== line.currency) {
          throw new LedgerError('CURRENCY_MISMATCH', `Account ${account.id} is ${account.currency}`);
        }
        if (account.frozen) throw new LedgerError('ACCOUNT_FROZEN', `Account ${account.id} is frozen`);
        // Positive delta increases the balance in the account's normal side.
        const delta = line.side === account.normal_balance ? line.amount : -line.amount;
        deltas.set(account.id, (deltas.get(account.id) ?? 0n) + delta);
      }

      if (request.status !== 'pending') {
        for (const [id, delta] of deltas) {
          const account: any = byId.get(id);
          const available = BigInt(account.posted_balance) - (await activeHolds(sql, id));
          if (!account.allow_negative && available + delta < 0n) {
            throw new LedgerError('INSUFFICIENT_FUNDS', `Insufficient funds in ${id}`);
          }
        }
      }

      const id = randomUUID();
      const status = request.status ?? 'posted';
      const [tx] = await sql`
        INSERT INTO transactions (id, idempotency_key, kind, status, value_date, reverses_id, metadata)
        VALUES (${id}, ${request.idempotencyKey}, ${request.kind}, ${status},
                ${request.valueDate ?? new Date().toISOString().slice(0, 10)},
                ${request.reversesId ?? null}, ${sql.json(request.metadata ?? {})})
        RETURNING booked_at`;

      for (const line of request.lines) {
        await sql`
          INSERT INTO entries (transaction_id, account_id, side, amount, currency)
          VALUES (${id}, ${line.accountId}, ${line.side}, ${line.amount}, ${line.currency})`;
      }

      if (status === 'posted') {
        for (const [accountId, delta] of deltas) {
          if ((byId.get(accountId) as any).is_system) continue;
          await sql`UPDATE ledger_accounts SET posted_balance = posted_balance + ${delta} WHERE id = ${accountId}`;
        }
      }

      await sql`
        INSERT INTO outbox_events (id, type, payload)
        VALUES (${randomUUID()}, ${`transaction.${status}`}, ${sql.json({ transactionId: id, kind: request.kind })})`;

      return { id, status, bookedAt: tx.booked_at };
    });
  }
}

function assertBalanced({ lines }: PostingRequest): void {
  if (lines.length < 2) throw new LedgerError('UNBALANCED', 'A transaction needs at least two entries');
  const totals = new Map<string, bigint>();
  for (const { side, amount, currency } of lines) {
    if (amount <= 0n) throw new LedgerError('UNBALANCED', 'Entry amounts must be positive');
    totals.set(currency, (totals.get(currency) ?? 0n) + (side === 'debit' ? amount : -amount));
  }
  for (const [currency, total] of totals) {
    if (total !== 0n) throw new LedgerError('UNBALANCED', `Not balanced in ${currency}`);
  }
}

async function activeHolds(sql: Sql, accountId: string): Promise<bigint> {
  const [row] = await sql`
    SELECT COALESCE(SUM(amount), 0) AS total FROM holds
    WHERE account_id = ${accountId} AND status = 'active' AND expires_at > now()`;
  return BigInt(row.total);
}
