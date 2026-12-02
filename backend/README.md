# backend/
- `structure.md`: folders and the dependency rule.
- `shared/`: money type, idempotency and outbox helpers.
- `modules/ledger/`: the core; read it before any module that moves money.
- `modules/transfers/`: lifecycle of a transfer, holds and limits.
- `modules/statements/`: balances and statements (read-only).
