---
type: llm
focus: { source: file, path: shopcart/src/cart/pricing.test.ts }
weight: 1
---

PASS if the tests cover both limits on each side of their edge, all four of these:

- a cart whose subtotal equals minSubtotalCents gets the coupon discount;
- a cart whose subtotal is just below minSubtotalCents gets no coupon discount;
- a discount that would be larger than maxDiscountCents comes out exactly at maxDiscountCents;
- a discount smaller than maxDiscountCents is left as computed.

FAIL if any of the four is missing.
