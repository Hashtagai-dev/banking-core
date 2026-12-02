export interface CreateTransferDto {
  sourceAccountId: string;
  /** Internal account id, or an external payee id for outgoing payments. */
  destination: { type: 'account'; accountId: string } | { type: 'payee'; payeeId: string };
  amount: string; // integer minor units as string
  currency: string;
  reference?: string; // shown on statements, max 140 chars
}

export interface TransferView {
  id: string;
  status: 'pending' | 'posted' | 'voided';
  amount: string;
  currency: string;
  fee: string;
  createdAt: string;
}
