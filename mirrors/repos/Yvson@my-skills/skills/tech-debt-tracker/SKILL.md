---
name: tech-debt-tracker
description: Catalog technical debt (item, cost of delay, interest/risk, payoff effort, priority) as a living tracker. Use when the user asks for a "tech debt list", "track technical debt", "debt backlog", or needs deferred-work items prioritized.
metadata:
  namespace: tech-debt
  topic: tech-debt-tracker
---

# Tech Debt Tracker

Debt items with cost-of-delay and payoff, so prioritization is economic — not vibes. Output **only** the Markdown tracker.

## Format

```markdown
## Tech debt tracker — updated <YYYY-MM-DD>

| # | Item | Location | Cost of delay | Risk/interest | Payoff effort | Priority |
|---|---|---|---|---|---|---|
| 1 | <debt> | `<path>` | <what it slows/breaks> | <incident/bug likelihood> | <S/M/L> | <P0–P2> |

### Details
#### #1 <item>
- **Interest paid:** <recurring cost: slower features, bugs, incidents>
- **Payoff:** <concrete fix sketch>
- **Done when:** <observable result>
```

## Rules

- **Cost of delay is mandatory:** what this debt slows, breaks, or risks *per month it stays*. Items without a cost are just wishes — flag them as such.
- **Interest vs principal separated:** recurring pain (interest) vs one-time fix cost (principal/payoff effort). Prioritize high-interest, low-principal items first.
- **Location is concrete:** file/module/component a developer can open. No invented paths.
- **Priority follows economics:** P0 = actively causing incidents/blocking; P1 = recurring drag; P2 = opportunistic (fix when touching nearby code).
- **Done-when is observable:** test coverage added, latency down, duplication removed — verifiable, not "cleaner code".
- **Living document:** mark paid-off items done with date instead of deleting (history shows the payoff). No preamble.
