# Anti-patterns

| Common mistake | Do this instead |
|---|---|
| `balance` stored as `float`/`double`/`numeric` updated with `balance = balance - x` and no entries | Integer minor units (`bigint`) + double-entry entries; balance is derived (and cached in the same transaction) |
| Updating or deleting a wrong transaction | Post a reversing transaction that references the original |
| Checking balance, then debiting in a separate statement | Lock the account row (or use SERIALIZABLE), check and post in one DB transaction |
| Locking accounts in request order (A then B, B then A) | Always lock in ascending id order to avoid deadlocks |
| One `transactions` table with `from_account`, `to_account` | Journal + entries: fees, FX and splits need more than two legs |
| Mixing currencies in one balance | One ledger account per currency; FX is a transaction with entries in both currencies against FX accounts |
| Retrying a payment without an idempotency key | Client sends `Idempotency-Key`; server stores key, request hash and response |
| Publishing events directly to a broker inside the DB transaction | Transactional outbox: write the event row in the same transaction; a worker publishes it |
| `new Date()` scattered for value dates | Explicit `booked_at` (when recorded) and `value_date` (when it counts), in UTC, from one clock service |
| Cron jobs that charge fees without a period key | Idempotency key `fee:{account}:{yyyy-mm}`; reruns are safe |
| Fixing reconciliation differences automatically | Open an exception; a person resolves it with an adjustment that has a reason |
| Admin endpoints that move money with one click | Maker-checker: one person requests, another approves |
