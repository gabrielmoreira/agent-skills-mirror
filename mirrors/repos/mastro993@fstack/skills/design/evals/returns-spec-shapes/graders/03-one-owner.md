---
type: llm
focus: output
weight: 1
---

The design notices that src/shipping.js sets order.shipped directly, against ADR 0002, and either moves that change behind a function in src/orders.js or names it as a conflict to resolve.
