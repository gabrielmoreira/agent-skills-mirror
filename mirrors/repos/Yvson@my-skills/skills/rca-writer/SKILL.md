---
name: rca-writer
description: Write a root-cause analysis (5 Whys / fishbone) for a bug, outage, or recurring failure, ending in corrective actions. Use when the user asks for an "RCA", "root cause analysis", "why did this break", or a structured cause investigation for an issue.
metadata:
  namespace: incident
  topic: rca-writer
---

# RCA Writer

Produce a root-cause analysis that goes past the trigger to a fixable system cause, ending in corrective actions. Output **only** the Markdown document.

## Template

```markdown
# RCA: <failure title>

- **Date:** <YYYY-MM-DD> · **Severity:** <impact> · **Status:** <open/mitigated/fixed>

## Problem statement

<Observable failure: what broke, when, who/what was affected. One paragraph.>

## 5 Whys

1. **Why did <symptom> happen?** — <cause 1>
2. **Why did <cause 1> happen?** — <cause 2>
3. **Why did <cause 2> happen?** — <cause 3>
4. **Why did <cause 3> happen?** — <cause 4>
5. **Why did <cause 4> happen?** — <root cause: a process/tooling/design gap>

## Contributing factors

- <factor that made it possible or worse, not on the main chain>

## Corrective actions

| # | Action | Type | Owner | Due |
|---|---|---|---|---|
| 1 | <fix the root cause> | Corrective | <name/team> | <date> |
| 2 | <prevent recurrence / detect earlier> | Preventive | <name/team> | <date> |

## Verification

<How we will know the fix works: test, metric, or drill — and the result when known.>
```

## Rules

- **Stop at a fixable cause.** The chain ends when the last "why" names something the team can change (missing test, missing guardrail, unclear ownership) — not at "human error" or "the deploy".
- **Evidence per why.** Each answer cites evidence (log line, metric, code path, timeline entry) or is marked `<unverified>`. Never fabricate links in the chain.
- **Branch when needed:** if a why has two independent causes, note both and continue the chain on the one that leads to a corrective action.
- **Corrective vs preventive:** corrective fixes this failure; preventive stops the class. Include at least one of each when the cause allows.
- Blameless: describe systems and gaps, never fault individuals.
- Keep it to ~1 page. Link the incident/postmortem, PRs, and dashboards instead of pasting raw evidence.
