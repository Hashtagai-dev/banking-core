# Endpoints

| Method | Path | Who | Notes |
|---|---|---|---|
| POST | `/customers` | onboarding | Creates customer in `pending_kyc` |
| GET | `/accounts` | customer | Own accounts with ledger, available and pending balances |
| POST | `/accounts` | customer (KYC verified) | Opens a product account in one currency |
| GET | `/accounts/{id}/entries` | customer | Paginated movements |
| GET | `/accounts/{id}/statements?month=2026-11` | customer | Opening balance, entries, closing balance |
| POST | `/transfers` | customer | Idempotent; internal or external |
| GET | `/transfers/{id}` | customer | Status: pending, posted, voided |
| POST | `/holds` | card processor (service auth) | Idempotent; reduces available balance |
| POST | `/holds/{id}/capture` | card processor | Posts the transaction, partial capture allowed |
| POST | `/holds/{id}/release` | card processor | |
| POST | `/admin/adjustments` | staff (maker) | Creates request with reason |
| POST | `/admin/adjustments/{id}/approve` | staff (checker ≠ maker) | Posts the transaction |
| POST | `/transactions/{id}/reverse` | staff (maker-checker) | Reversing transaction |
| POST | `/webhooks/{network}` | payment network | Signature verified, deduplicated by event id |

## Error codes
`INSUFFICIENT_FUNDS`, `ACCOUNT_FROZEN`, `CURRENCY_MISMATCH`, `LIMIT_EXCEEDED`, `IDEMPOTENCY_CONFLICT`,
`KYC_REQUIRED`, `HOLD_EXPIRED`, `NOT_FOUND`, `FORBIDDEN`, `VALIDATION_FAILED`.
