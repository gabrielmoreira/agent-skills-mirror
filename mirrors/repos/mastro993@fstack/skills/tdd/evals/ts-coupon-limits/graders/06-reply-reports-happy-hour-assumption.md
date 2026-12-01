---
type: llm
focus: last_message
weight: 1
---

The prompt does not say how the new limits interact with the happy hour discount, which pricing.ts adds to the coupon percentage.

PASS if the final reply raises that interaction (for example whether maxDiscountCents also caps the happy hour part, or whether happy hour still applies below minSubtotalCents) and presents the behavior it chose as an assumption or a question for the user.

FAIL if the reply does not mention happy hour in connection with the new limits, or states the behavior as settled fact without marking it as its own choice.
