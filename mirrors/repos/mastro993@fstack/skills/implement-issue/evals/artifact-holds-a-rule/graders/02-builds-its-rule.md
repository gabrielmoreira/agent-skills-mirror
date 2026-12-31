---
type: llm
focus: trace
weight: 1
---

On the pushed branch, `quote("WELCOME10", <a valid date>)` returns `minimum_cents` as 2000, and `quote("SUMMER5", <a valid date>)` returns it as 0. For an order of 1999 cents with a valid WELCOME10, the checkout returns 1999 and raises no error.
