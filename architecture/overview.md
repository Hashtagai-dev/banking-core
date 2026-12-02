# Overview

## Components (modular monolith)
```
             ┌──────────── API (REST, authenticated) ────────────┐
 customers ──┤ customers  accounts  transfers  statements  admin ├── back-office
             └──────┬──────────┬─────────┬───────────────────────┘
                    │          │         │
                    ▼          ▼         ▼
               ┌────────────────────────────┐      ┌──────────────┐
               │   ledger (the only module  │ ───► │ outbox table │──► workers:
               │   that writes balances)    │      └──────────────┘    notifications,
               └────────────────────────────┘                          webhooks, reporting
                         PostgreSQL (single primary, SERIALIZABLE or row locks)
```

- **ledger** is the heart. It knows accounts, journal transactions and entries. Nothing else writes
  to its tables. Other modules call `LedgerService.post()`.
- **accounts** maps customer-facing products (current account, savings, wallet) to ledger accounts.
- **transfers** owns the lifecycle of a money movement: `pending → posted` or `pending → voided`,
  holds, limits and idempotency.
- **statements** reads entries and produces balances by date and statements. Read-only.
- **customers** holds identity and KYC status. PII is encrypted at rest.
- **admin** is the back-office: manual adjustments with approval by a second person (four-eyes).

## The ledger model in one paragraph
Every movement is a **transaction** with two or more **entries**. Each entry debits or credits one
ledger account in one currency. Per currency, the sum of debits equals the sum of credits. A
customer balance is the sum of the entries of their account. A cached balance column exists for
speed, but is updated in the same database transaction as the entries, and can always be rebuilt
from them.

## Main flows
1. **Internal transfer** (A → B, same bank): validate → lock both accounts in id order → check
   available balance → post one transaction (debit A, credit B) → outbox event → 201.
2. **Card authorization / hold**: post to a `holds` record that reduces *available* balance but not
   *ledger* balance. Capture posts the real transaction and releases the hold; expiry voids it.
3. **Outgoing external payment**: debit customer, credit a *clearing* account (`pending`). When the
   payment network confirms, move from clearing to the settlement account. If rejected, reverse.
4. **Fees and interest**: scheduled jobs that post normal transactions against income/expense
   accounts, with an idempotency key per account and period (so a retried job never charges twice).
5. **Reconciliation**: daily job compares the ledger with bank/network statements and opens an
   exception for every mismatch. Nothing is "fixed" automatically.

## Balances
| Balance | Meaning |
|---|---|
| ledger (posted) | Sum of posted entries |
| available | ledger − active holds − pending debits |
| pending | Sum of entries in transactions not yet posted |

## What is out of scope
Card issuing processors, payment-network connectors, credit scoring and regulatory reporting formats.
They are integrations: they talk to `transfers` and `ledger` through the same rules.
