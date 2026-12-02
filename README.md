# Blueprint: banking-core

Core banking for a digital bank, wallet or fintech: customers, accounts, a **double-entry ledger**,
transfers, holds, fees and reconciliation. This is the part of a financial system where a bug
means money appears or disappears, so the rules here are strict.

## Read only what the request needs
Always start with `architecture/overview.md` and `architecture/anti-patterns.md`.

| Request | Then read |
|---|---|
| Full core banking / wallet | `architecture/` → `data/` → `api/` → `backend/` → `infra/` |
| Only the ledger | `architecture/decisions/001-double-entry-ledger.md` → `data/` → `backend/modules/ledger/` |
| Transfers / payments | `backend/modules/transfers/` → `architecture/decisions/002-idempotency.md` |
| Reports, statements | `backend/modules/statements/` → `data/model.md` |
| Security / audit review | `architecture/security.md` → skill `money-safety-review` |

## Map
```
banking-core/
├── blueprint.json
├── architecture/   overview, security, anti-patterns, references, decisions (ADRs)
├── data/           model and PostgreSQL schema
├── api/            endpoints and error codes
├── backend/        structure, shared/ and modules with contracts/ and examples/
├── frontend/       back-office and customer pages
├── infra/          processes, jobs, observability
├── skills/         tasks the agent can run (SKILL.md)
└── workflows/      processes that cross layers
```

## Rules
- This Blueprint is **reference**: write your own code, adapted to the stack requested.
- Money is an integer in minor units (`bigint`), never a float.
- Ledger entries are never updated or deleted. Mistakes are fixed with a new, reversing transaction.
- Every write that moves money takes an idempotency key.
- No stack requested: TypeScript + NestJS + PostgreSQL is the reference used in the examples.
- This is not legal or compliance advice: KYC/AML, licensing and reporting depend on the country.
# banking-core
