---
name: money-safety-review
description: Review code that touches balances, transfers or the ledger for double spend, rounding, idempotency and audit problems before it is merged.
---

# Money safety review
Check each item and report file:line for every problem.
- Amounts are integers in minor units (bigint/`bigint` column). No float, no `Number` for money.
- Every money-moving write has an idempotency key and handles a repeated key.
- Balance check and posting happen in the same DB transaction, with accounts locked in id order (or SERIALIZABLE with retry).
- Entries are never updated or deleted; corrections are reversals.
- Each transaction is balanced per currency; there is a test for it.
- Rounding uses the shared half-even helper, once.
- Events go through the outbox, not directly to a broker inside the transaction.
- Admin money actions require a second approver and write the audit log.
- Logs contain no PII, card numbers or tokens.
- Queries are scoped by the authenticated customer (no IDOR).
