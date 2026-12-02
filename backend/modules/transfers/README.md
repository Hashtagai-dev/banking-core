# transfers module
Owns the transfer lifecycle and business rules. Money moves only through `LedgerService.post()`.

| Step | Rule |
|---|---|
| Validate | Amount > 0, currencies match, source account belongs to the caller, destination exists |
| Limits | Daily/monthly limits per customer and per KYC level; step-up auth above a threshold |
| Fees | Fee is an extra line in the same transaction (debit customer, credit fee income) |
| Internal | One posted transaction: debit source, credit destination |
| External | Pending transaction to clearing; settled or reversed when the network answers |

Examples: `examples/transfers.service.ts`. Contracts: `contracts/transfer.dto.ts`.
