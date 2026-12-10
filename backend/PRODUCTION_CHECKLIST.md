# Production checklist — must complete before accepting customer money

- [ ] Create Digiflazz buyer account; configure API username/key and IP allowlist if required.
- [ ] Confirm product list and customer-number formats with real supplier SKUs.
- [ ] Store product catalog in a database and refresh on a scheduled interval.
- [ ] Add database (orders, payments, users, audit log) and unique ref_id constraint.
- [ ] Add customer authentication and admin role authorization.
- [ ] Integrate a payment gateway; create order as unpaid, then verify signed payment webhook server-side.
- [ ] Only call Digiflazz after verified payment, not from a client-controlled button.
- [ ] Verify Digiflazz webhook HMAC signature and update order state idempotently.
- [ ] Never retry a pending transaction with a new ref_id; follow Digiflazz status-check guidance.
- [ ] Add rate limits, input validation, monitoring, backups, refund/reconciliation process.
- [ ] Set DIGIFLAZZ_TESTING=false only after successful test-mode validation.
- [ ] Security review and end-to-end test before launch.
