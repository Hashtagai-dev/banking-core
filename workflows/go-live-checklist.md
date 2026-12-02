# Go-live checklist
- [ ] Ledger invariants monitored: unbalanced = 0, balance drift = 0.
- [ ] Concurrency test: 100 parallel debits on one account never overdraw.
- [ ] Idempotency test on every money-moving endpoint.
- [ ] Restore from backup tested in the last 30 days.
- [ ] Maker-checker on adjustments and reversals.
- [ ] Reconciliation running daily, with someone owning exceptions.
- [ ] Penetration test and threat model reviewed.
- [ ] Legal/compliance sign-off for the country (licence, KYC/AML, data protection).
