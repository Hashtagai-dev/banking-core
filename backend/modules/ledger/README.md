# ledger module
The only code allowed to write `transactions`, `entries` and `ledger_accounts.posted_balance`.

- `contracts/ledger.types.ts`: what other modules send (`PostingRequest`).
- `examples/ledger.service.ts`: `post()` validates balance, locks accounts in order, checks limits,
  inserts entries, updates cached balances and writes the outbox event, all in one DB transaction.
- `examples/reverse.ts`: corrections as reversing transactions.

Invariants to test: unbalanced request rejected; concurrent debits never overdraw; the same
idempotency key never posts twice; reversal of a reversal is rejected.
