# 003: Concurrency control with ordered row locks

## Decision
Use `READ COMMITTED` + `SELECT … FROM ledger_accounts WHERE id = ANY($1) ORDER BY id FOR UPDATE`
for the accounts touched by a transaction, then check limits and insert entries.

Alternative accepted when the team prefers it: `SERIALIZABLE` isolation with an automatic retry on
`40001` (serialization failure), max 3 attempts with jitter.

## Why not optimistic locking only
Hot accounts (the bank's fee income, clearing accounts) are touched by every transaction. Do not
lock them: system accounts are flagged `allow_negative`/`no_lock` and only receive credits/debits
without balance checks, so they are not a bottleneck.

## Consequences
No double spend. Lock order prevents deadlocks. Throughput per customer account is serialized,
which is the correct behaviour for money.
