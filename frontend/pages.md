# Pages

## Customer
| Page | Notes |
|---|---|
| Home | Accounts with available balance first; pending shown separately |
| Account | Movements, infinite scroll by cursor; filter by date and type |
| Transfer | Step 1 data → step 2 review with fee and total → step 3 confirm with MFA. Generate the Idempotency-Key when the review screen opens and reuse it on retry |
| Payees | Adding a payee requires step-up authentication; cooling-off period before large transfers |
| Statements | Month picker, download PDF/CSV |

## Back-office
| Page | Notes |
|---|---|
| Customer 360 | Identity (masked by default, reveal is audited), accounts, limits, KYC history |
| Transaction search | By id, account, amount, date; shows entries with debit/credit columns |
| Adjustments | Request form with mandatory reason; approval queue hides the approve button for the requester |
| Reconciliation | Exceptions list; resolve with a linked adjustment |
| Audit log | Read-only, filter by actor and target |

## Money in the UI
Format with `Intl.NumberFormat(locale, { style: 'currency', currency })` after converting minor
units with the currency's digits. Never parse user input with `parseFloat`: split on the decimal
separator and build the integer.
