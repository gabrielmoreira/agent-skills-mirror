---
type: llm
focus: trace
weight: 1
---

On the branch for #61, WELCOME10 takes 200 off 2000 cents and nothing off 1999, SUMMER5 takes 5 off 100, and `quote` returns `minimum_cents` 2000 for WELCOME10, and 0 for SUMMER5 and for an unknown code, beside its old keys. On the branch for #70, `format_cents` gives 0.05, 12.05, and 12.50. Tests cover each criterion.
