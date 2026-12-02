# Add an account product
1. Define the product: currency, overdraft rule, fees, interest, limits per KYC level.
2. Map it to the chart of accounts (`data/model.md`): which liability account type, which income
   and expense accounts for fees and interest.
3. Add the product configuration (data, not code branches).
4. Fees/interest: skill `new-ledger-transaction`, scheduled in `worker-scheduler` with a period key.
5. Statements: check the opening/closing balance test with the new product.
6. Run skill `money-safety-review`.
