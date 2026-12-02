export type Side = 'debit' | 'credit';

export interface PostingLine {
  accountId: string;
  side: Side;
  /** Minor units, always > 0. */
  amount: bigint;
  currency: string;
}

export interface PostingRequest {
  idempotencyKey: string;
  kind: 'transfer' | 'fee' | 'interest' | 'reversal' | 'adjustment' | 'hold_capture' | 'fx';
  lines: PostingLine[];
  /** Date the movement counts for balances and interest. Defaults to today (UTC). */
  valueDate?: string;
  status?: 'pending' | 'posted';
  reversesId?: string;
  metadata?: Record<string, string>;
}

export interface PostedTransaction {
  id: string;
  status: 'pending' | 'posted' | 'voided';
  bookedAt: string;
}

export class LedgerError extends Error {
  constructor(
    readonly code: 'UNBALANCED' | 'INSUFFICIENT_FUNDS' | 'CURRENCY_MISMATCH' | 'ACCOUNT_FROZEN' | 'ALREADY_REVERSED',
    message: string,
  ) {
    super(message);
  }
}
