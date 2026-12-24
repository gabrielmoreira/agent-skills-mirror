---
name: payment-webhooks
description: Use when adding or changing a payment webhook handler, such as a new Stripe event or an Adyen notification that fails.
---

# Payment webhooks

Handlers live in `services/payments/webhooks/`, one file per provider.

- Check the signature on the raw request bytes, before parsing. Parsing and re-serializing the body changes the bytes, and the signature no longer matches.
- Answer the provider first, then enqueue the work. Providers retry after a few seconds without an answer.
- Process each event once. Store the provider's payment reference in the `webhook_events` table, and skip an event whose reference is already there.
- Test a handler against the recorded payloads in `services/payments/webhooks/fixtures/`.

## Providers

- Before changing the Stripe handler, read [references/stripe.md](references/stripe.md).
- Before changing the Adyen handler, read [references/adyen.md](references/adyen.md).
