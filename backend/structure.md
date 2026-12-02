# Structure (NestJS reference)
```
src/
├── shared/            money.ts, idempotency.ts, outbox.ts, clock.ts, db.ts
├── modules/
│   ├── ledger/        the only writer of ledger tables
│   ├── accounts/
│   ├── transfers/
│   ├── holds/
│   ├── statements/
│   ├── customers/
│   └── admin/         adjustments with maker-checker
├── workers/           outbox publisher, hold expiry, fees, interest, reconciliation
└── main.ts
```

## Dependency rule
`transfers`, `holds`, `admin` → `ledger`. `ledger` depends on nothing but `shared`. `statements`
reads the ledger tables through a read-only repository. No module touches another module's tables.
