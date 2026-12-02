# 004: Transactional outbox for events

## Decision
Events (`transfer.posted`, `hold.expired`, …) are inserted into `outbox_events` in the same DB
transaction that changed the ledger. A worker reads unpublished rows with
`FOR UPDATE SKIP LOCKED`, publishes them (queue, webhooks, notifications) and marks them sent.
Consumers deduplicate by `event_id`.

## Consequences
No event is lost and no event is published for a rolled-back transaction. Delivery is
at-least-once, so consumers must be idempotent.
