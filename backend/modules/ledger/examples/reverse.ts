import type { Sql } from '../../../shared/db.js';
import { LedgerError } from '../contracts/ledger.types.js';
import type { LedgerService } from './ledger.service.js';

/** Corrects a posted transaction by posting the same entries with sides swapped. */
export async function reverse(sql: Sql, ledger: LedgerService, transactionId: string, reason: string) {
  const [already] = await sql`SELECT id FROM transactions WHERE reverses_id = ${transactionId}`;
  if (already) throw new LedgerError('ALREADY_REVERSED', 'This transaction was already reversed');

  const [original] = await sql`SELECT kind FROM transactions WHERE id = ${transactionId}`;
  if (original?.kind === 'reversal') {
    throw new LedgerError('ALREADY_REVERSED', 'Post a new transaction instead of reversing a reversal');
  }

  const entries = await sql`
    SELECT account_id, side, amount, currency FROM entries WHERE transaction_id = ${transactionId}`;

  return ledger.post({
    idempotencyKey: `reversal:${transactionId}`,
    kind: 'reversal',
    reversesId: transactionId,
    metadata: { reason },
    lines: entries.map((entry: any) => ({
      accountId: entry.account_id,
      side: entry.side === 'debit' ? 'credit' : 'debit',
      amount: BigInt(entry.amount),
      currency: entry.currency,
    })),
  });
}
