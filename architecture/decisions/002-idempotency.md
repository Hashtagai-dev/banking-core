# 002: Idempotency keys on every money-moving request

## Decision
- Header `Idempotency-Key` (client-generated UUID) is **required** on `POST /transfers`,
  `/holds`, `/adjustments`.
- Table `idempotency_keys(key, scope, request_hash, status, response, created_at)` with a unique
  index on `(scope, key)`; `scope` is the customer or API client.
- First request inserts the key with status `processing` in its own transaction, then does the work.
- Same key + same `request_hash` returns the stored response; same key + different body → `409`.
- A key stuck in `processing` (crash) is recovered by a job that checks whether the transaction
  exists in the ledger (`transactions.idempotency_key`).
- Keys expire after 24–72 h.

## Consequences
Clients and internal jobs can retry safely. The ledger also stores the key on the transaction, so a
duplicate post is impossible even if the idempotency table is lost (unique constraint).
