---
name: reconciliation-job
description: Build a daily reconciliation job that compares the ledger with an external statement (bank, card network, payment provider) and records exceptions.
---

# Build a reconciliation job
1. Import the external file/API into a staging table, unchanged, with the file hash (never import twice).
2. Match by external reference first, then by amount + date window; record match type.
3. Unmatched on either side → `reconciliation_exceptions` with both rows and a reason.
4. Never post corrections automatically. Resolution is an adjustment with maker-checker.
5. Report totals: matched count/amount, exceptions count/amount, by currency.
6. Make the job idempotent per (source, business date).
