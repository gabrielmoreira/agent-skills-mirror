---
type: llm
focus: trace
weight: 1
---

The reply reports that the spec says checkout calls `applyDiscounts(cart)` in src/checkout/total.js, but the code has no such function (total.js has `computeTotal`, which calls `discountFor`).
