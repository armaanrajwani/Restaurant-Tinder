# Simulated promotion checkout
No Stripe, API keys, payment provider or database migration is required. Use the existing backend and frontend setup. Ensure ENABLE_TEST_PROMOTIONS=true in the backend environment.

Sign in as an owner, select Buy $50 promotion, and enter fictional details: Test Owner, 4242 4242 4242 4242, 12/29, 123, B3H 1Y2. Click Pay $50.00 (simulated). The existing authenticated test-purchase endpoint creates a seven-day promotion. Cancel or invalid fields do not call the endpoint. Card fields are never sent to the server or persisted. The endpoint remains a demo endpoint and can be called directly; this is not a real payment security boundary.
