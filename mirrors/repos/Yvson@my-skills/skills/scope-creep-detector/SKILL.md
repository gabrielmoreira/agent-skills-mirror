---
name: scope-creep-detector
description: Compare a new request/change against the original scope and flag additions with cost and options (accept, defer, split). Use when the user asks to "check for scope creep", "is this in scope", "compare to the original plan", or a task keeps growing.
metadata:
  namespace: planning
  topic: scope-creep-detector
---

# Scope Creep Detector

Diff the ask against the agreed scope; price every addition. Output **only** the Markdown analysis.

## Format

```markdown
## Scope check: <task/feature>

**Original scope:** <agreed items, from the issue/plan>

| # | Addition | In original scope? | Cost | Recommendation |
|---|---|---|---|---|
| 1 | <new item> | No — <why it's new> | <S/M/L or hours> | Defer / split / accept |

**Verdict:** <on track / creeping (+N items) / needs re-estimation>
**Options:** <accept with re-estimate · defer to follow-up · split into new task>
```

## Rules

- **Original scope comes from evidence:** the issue, plan, or agreement text — quote/paraphrase it faithfully. No original scope available → say so and ask for it instead of inventing a baseline.
- **Every addition priced:** relative size (S/M/L) or hours with the basis. Unpriced creep is how deadlines die.
- **Classify honestly:** in-scope clarification (same outcome, clearer) vs genuine addition (new outcome). Clarifications aren't creep — don't flag them as such.
- **Recommendations are explicit:** defer (follow-up issue), split (separate task), or accept (with re-estimate). "Maybe later" is not a recommendation.
- **Verdict quantifies:** "+3 items, ~40% growth" beats "scope creeping a bit".
- No invented original scope, costs, or deadlines — `<TODO>` placeholders.
