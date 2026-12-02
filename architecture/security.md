# Security

| Threat | Control |
|---|---|
| Double spend through concurrent requests | Row locks on the affected accounts (`SELECT … FOR UPDATE`, always in ascending id order) or `SERIALIZABLE` with retry |
| Duplicate transfers from client retries | Idempotency key required on every money-moving `POST`; same key + same body returns the original result, different body returns 409 |
| Tampering with history | Entries are append-only: no `UPDATE`/`DELETE` grants on `ledger_entries` for the app role; a hash chain per account is optional for tamper evidence |
| Insider fraud | Manual adjustments need a second approver; every admin action goes to an append-only audit log with who, what, when, why |
| Account takeover | MFA for customers and staff; step-up authentication for new payees and large amounts; device binding |
| Enumeration / IDOR | Public ids are random (UUID/ULID); every query is scoped by the authenticated customer |
| Leaking PII | Encrypt national id, document numbers and phone at rest (envelope encryption, keys in a KMS); mask in logs |
| Injection | Parameterized queries only; amounts and currencies validated as integers and ISO 4217 codes |
| Replay of webhooks from payment networks | Verify signatures, timestamps and unique event ids before processing |
| Rounding abuse | One rounding rule (half-even) applied in one place; fractions of minor units are never stored |

## Database roles
- `app_rw`: `INSERT` + `SELECT` on ledger tables, no `UPDATE`/`DELETE` on entries.
- `app_ro`: reporting, replicas only.
- Migrations run with a separate owner role, never the app role.

## Logs
Never log full card numbers, document numbers, tokens or passwords. Log ids and amounts.
