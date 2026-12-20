---
name: decision-matrix-writer
description: Build a weighted decision matrix (criteria, weights, scores, totals, recommendation) for choosing between options. Use when the user asks for a "decision matrix", "compare options X vs Y", "score these alternatives", or needs a defensible choice record.
metadata:
  namespace: decisions
  topic: decision-matrix-writer
---

# Decision Matrix Writer

Transparent scoring so the choice can be defended and revisited. Output **only** the Markdown matrix + recommendation.

## Format

```markdown
## Decision: <question>

| Criterion | Weight | <Option A> | <Option B> | <Option C> |
|---|---|---|---|---|
| <criterion> | <1–5> | <score 1–5 + evidence> | <score> | <score> |
| **Weighted total** | | **<total>** | **<total>** | **<total>** |

**Recommendation:** <winner> — <why, tied to the highest-weighted criteria>

**Sensitivity:** <what would have to change for the runner-up to win>
```

## Rules

- **Criteria from the decision's goals**, weights reflecting priorities (sum-normalized or 1–5 — state which). Equal weights everywhere means no priorities — flag it.
- **Scores need evidence:** one clause per cell ("supports X, lacks Y") grounded in docs/benchmarks/experience. Bare numbers invite disputes; `<TODO: verify>` for unknowns.
- **Totals computed honestly:** weighted sums shown; arithmetic checked. No fudging scores to crown a favorite.
- **Sensitivity note mandatory:** which criterion/weight flip changes the winner. Decisions without sensitivity analysis look more certain than they are.
- **Options are real:** include "do nothing/status quo" when it's a genuine contender.
- No invented benchmarks, prices, or capabilities. Keep to ~1 page; link evidence instead of pasting it.
