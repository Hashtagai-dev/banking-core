# Data model

| Entity | Key fields | Invariants |
|---|---|---|
| `customers` | id, status, kyc_status, encrypted PII | Cannot open accounts until `kyc_status = verified` |
| `ledger_accounts` | id, code, type, currency, normal_balance, owner (customer or system), posted_balance, version | One currency per account; system accounts flagged |
| `transactions` | id, idempotency_key, kind, status (`pending`/`posted`/`voided`), booked_at, value_date, reverses_id, metadata | Unique `idempotency_key`; `reverses_id` points to the original |
| `entries` | id, transaction_id, account_id, direction (`debit`/`credit`), amount (bigint > 0), currency | Per transaction and currency: Σ debit = Σ credit |
| `holds` | id, account_id, amount, status (`active`/`captured`/`released`/`expired`), expires_at | Reduce available balance only while `active` |
| `idempotency_keys` | scope, key, request_hash, status, response | Unique (scope, key) |
| `outbox_events` | id, type, payload, created_at, published_at | Written in the same transaction as the change |
| `audit_log` | id, actor, action, target, reason, before/after, at | Append-only |
| `adjustment_requests` | id, requested_by, approved_by, status, transaction_id | `approved_by ≠ requested_by` |

## Chart of accounts (minimum)
| Code | Type | Normal | Use |
|---|---|---|---|
| `2000-{customer}` | liability | credit | Customer deposits (one per customer, per currency) |
| `1000` | asset | debit | Cash at settlement bank |
| `1100` | asset | debit | Clearing (payments in flight) |
| `4000` | income | credit | Fee income |
| `5000` | expense | debit | Interest expense |
| `3900` | equity | credit | Opening balances / suspense (investigate anything that lands here) |

## Amounts
`amount` is a positive integer in the currency's minor unit (AOA, EUR, USD: 2 decimals; JPY: 0;
KWD: 3). Direction says debit or credit. Never store negative amounts in entries.
