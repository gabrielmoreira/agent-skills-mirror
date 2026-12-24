# Stripe events

- Answer with any 2xx status. The body is ignored.
- Events arrive out of order. Read the object's current state from the API before acting on `payment_intent.*` events.
- The endpoint secret differs between test and live mode. Read it from `STRIPE_WEBHOOK_SECRET`.
