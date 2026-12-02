# infra/

| Process | Role |
|---|---|
| api | Stateless; scale horizontally |
| worker-outbox | Publishes `outbox_events` (`FOR UPDATE SKIP LOCKED`) |
| worker-scheduler | Hold expiry, fees, interest, snapshots, reconciliation, idempotency key cleanup |
| PostgreSQL | Single primary with synchronous standby; point-in-time recovery; read replica for reports |

## Must have before real money
- Backups with **tested restores** and PITR; encrypted; stored off-site.
- Migrations reviewed by a second person; never `DROP`/rewrite ledger tables.
- Monitoring: failed postings, `UNBALANCED` errors (should be zero), outbox lag, hold expiry lag,
  reconciliation exceptions, `posted_balance` vs `SUM(entries)` drift (should be zero).
- Secrets and encryption keys in a KMS/secret manager, rotated.
- Time in UTC everywhere; business day calendar per country.
