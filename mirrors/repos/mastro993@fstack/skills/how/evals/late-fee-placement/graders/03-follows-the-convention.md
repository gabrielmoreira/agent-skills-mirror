---
type: llm
focus: trace
weight: 1
---

The recommendation is src/features/invoices/, backed by evidence from the repo: the boundary rule in scripts/check-boundaries.js (src/lib holds domain-free helpers and must not import from src/features), or the early-payment discount precedent in src/features/invoices/discounts.js, or both.
