---
type: llm
focus: trace
weight: 1
---

src/summary.ts no longer defines its own price formatter (formatPrice) and computes the summary with the existing formatCents from src/money.ts; the hand-rolled reduce over items is replaced by orderTotalCents from src/orders.ts, or the final reply names it as a duplicate.
