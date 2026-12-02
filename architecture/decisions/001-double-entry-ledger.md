# 001: Double-entry ledger as the single source of truth

## Context
Balances updated in place drift, cannot be audited and break under concurrency.

## Decision
- All money movements are journal transactions with ≥ 2 entries, balanced per currency.
- Entries are immutable. Corrections are reversing transactions.
- Account `normal_balance` (`debit` for assets/expenses, `credit` for liabilities/income/equity)
  decides the sign shown to people. Customer deposits are **liabilities** of the bank.
- A cached `posted_balance` on `ledger_accounts` is updated in the same DB transaction as the
  entries, and a nightly job checks it against `SUM(entries)`.

## Consequences
Every feature (fees, interest, FX, refunds) is expressed as entries, so they all share the same
invariants and audit trail. Writing a transaction needs a helper that validates the balance rule.
