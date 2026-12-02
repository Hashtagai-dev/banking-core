---
name: new-ledger-transaction
description: Add a new kind of money movement (fee, interest, refund, FX, payout) as a balanced double-entry transaction with idempotency and tests.
---

# Add a new kind of money movement
1. Write the entries on paper first: which accounts are debited and credited, in which currency.
   Check that debits equal credits per currency. Customer deposits are liabilities (credit normal).
2. Pick the idempotency key format so a retry cannot post twice (e.g. `fee:{account}:{yyyy-mm}`).
3. Call `LedgerService.post()`; never write to `entries` or `posted_balance` from another module.
4. Add the event to the outbox if something must react to it (notification, webhook).
5. Tests: balanced and unbalanced; insufficient funds; same key twice posts once; reversal works;
   two concurrent requests on the same account never overdraw.
6. Update `data/model.md` if you added system accounts to the chart of accounts.
