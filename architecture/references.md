# References

Well-known open-source projects in this space, and what this Blueprint takes from each. Only
ideas and patterns are used here; no code is copied. Check each project's licence before reusing
anything from it.

| Project | What to learn from it |
|---|---|
| [apache/fineract](https://github.com/apache/fineract) | Complete core banking (loans, savings, accounting rules); how products map to GL accounts |
| [tigerbeetle/tigerbeetle](https://github.com/tigerbeetle/tigerbeetle) | Financial database built around debits/credits, pending (two-phase) transfers, linked transfers and balance limits |
| [formancehq/ledger](https://github.com/formancehq/ledger) | Programmable double-entry ledger; postings, accounts as addresses, metadata |
| [mojaloop](https://github.com/mojaloop) | Interoperable instant payments; quotes, transfers, settlement between participants |
| [moov-io](https://github.com/moov-io) | Libraries for payment file formats (ACH, wire, ISO 8583) and their validation |

Further reading: the "Accounting for Developers" series by Modern Treasury, and Martin Fowler's
"Accounting Patterns" (account, entry, posting rules).
