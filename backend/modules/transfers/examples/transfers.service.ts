import { fromJson, percentage } from '../../../shared/money.js';
import { idempotent } from '../../../shared/idempotency.js';
import type { Sql } from '../../../shared/db.js';
import type { LedgerService } from '../../ledger/examples/ledger.service.js';
import type { CreateTransferDto } from '../contracts/transfer.dto.js';

const FEE_BASIS_POINTS = 50n; // 0.5%, example only
const FEE_INCOME_ACCOUNT = 'acc_fee_income';
const CLEARING_ACCOUNT = 'acc_clearing';

export class TransfersService {
  constructor(
    private readonly sql: Sql,
    private readonly ledger: LedgerService,
  ) {}

  create(customerId: string, idempotencyKey: string, dto: CreateTransferDto) {
    return idempotent(this.sql, `customer:${customerId}`, idempotencyKey, dto, async () => {
      const amount = fromJson({ amount: dto.amount, currency: dto.currency });
      if (amount.amount <= 0n) throw new Error('VALIDATION_FAILED: amount must be positive');
      await this.assertOwner(customerId, dto.sourceAccountId);
      await this.assertWithinLimits(customerId, amount.amount);

      const fee = percentage(amount, FEE_BASIS_POINTS);
      const external = dto.destination.type === 'payee';
      const target = dto.destination.type === 'account' ? dto.destination.accountId : CLEARING_ACCOUNT;

      const lines = [
        { accountId: dto.sourceAccountId, side: 'debit' as const, amount: amount.amount + fee.amount, currency: amount.currency },
        { accountId: target, side: 'credit' as const, amount: amount.amount, currency: amount.currency },
      ];
      if (fee.amount > 0n) {
        lines.push({ accountId: FEE_INCOME_ACCOUNT, side: 'credit', amount: fee.amount, currency: amount.currency });
      }

      const tx = await this.ledger.post({
        idempotencyKey: `transfer:${customerId}:${idempotencyKey}`,
        kind: 'transfer',
        // External: money leaves the customer now and sits in clearing until the network confirms.
        status: 'posted',
        lines,
        metadata: { reference: dto.reference ?? '', external: String(external) },
      });

      return { id: tx.id, status: external ? 'pending' : 'posted', amount: dto.amount, currency: dto.currency, fee: fee.amount.toString(), createdAt: tx.bookedAt };
    });
  }

  private async assertOwner(customerId: string, accountId: string) {
    const [row] = await this.sql`SELECT 1 FROM ledger_accounts WHERE id = ${accountId} AND customer_id = ${customerId}`;
    if (!row) throw new Error('NOT_FOUND'); // same answer for "not yours" and "does not exist"
  }

  private async assertWithinLimits(customerId: string, amount: bigint) {
    const [row] = await this.sql`
      SELECT COALESCE(SUM(e.amount), 0) AS today
      FROM entries e JOIN transactions t ON t.id = e.transaction_id
      JOIN ledger_accounts a ON a.id = e.account_id
      WHERE a.customer_id = ${customerId} AND e.side = 'debit' AND t.kind = 'transfer'
        AND t.booked_at >= date_trunc('day', now())`;
    const dailyLimit = 50_000_000n; // per KYC level in a real system
    if (BigInt(row.today) + amount > dailyLimit) throw new Error('LIMIT_EXCEEDED');
  }
}
