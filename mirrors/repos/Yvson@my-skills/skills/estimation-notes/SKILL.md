---
name: estimation-notes
description: Produce estimation notes for a task or feature — scope assumptions, breakdown, risks, and a relative estimate with confidence. Use when the user asks to "estimate this", "how long will X take", "story points for...", or needs sizing rationale for planning/poker.
metadata:
  namespace: planning
  topic: estimation-notes
---

# Estimation Notes

Estimate from scope, not optimism. Output **only** the Markdown notes, ready for planning, poker, or an issue comment.

## Format

```markdown
## Estimate: <task/feature title>

**Size:** <S/M/L or points> · **Confidence:** <low/medium/high> · **Basis:** <what the size assumes>

### Scope included
- <in-scope item>

### Scope excluded
- <explicitly out-of-scope item>

### Breakdown
| Part | Size | Notes |
|---|---|---|
| <component> | <S/M/L> | <assumption or risk> |

### Risks & unknowns
- <risk> — <mitigation or spike>

### Assumptions
- <assumption the estimate depends on>
```

## Rules

- **Estimate the work described, then name what is excluded.** Most underestimates are scope creep in disguise — the excluded list is mandatory.
- **Relative sizes only** (S/M/L or points vs a known reference task). Convert to time only when the user asks, and label it a range ("M ≈ 2–4 dev-days"), never a date commitment.
- **Confidence reflects unknowns:** low when discovery is needed, high when the team has done it before. State what would raise confidence (a spike, a prototype).
- **Breakdown sums honestly:** if parts are M + M + S, the total is not S. Show the parts; let the total follow.
- **Risks are concrete** (external dependency, unclear requirement, migration) each with a mitigation or a timeboxed spike task.
- No preamble. If requirements are missing, estimate the discovery needed to estimate ("needs a 2h spike on X first") instead of guessing a number.
