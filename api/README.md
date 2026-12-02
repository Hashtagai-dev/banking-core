# api/
`endpoints.md` lists the REST contract. Conventions:
- Amounts as **strings of integers in minor units** plus `currency` (`{"amount":"1500","currency":"AOA"}`)
  so JavaScript clients never lose precision.
- `Idempotency-Key` header required on every `POST` that moves money.
- Errors: `{ "error": { "code": "INSUFFICIENT_FUNDS", "message": "..." } }` with stable codes.
- Lists are cursor-paginated (`?cursor=…&limit=50`), newest first.
