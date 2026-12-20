---
name: daily-planner
description: Turn a task dump into a prioritized daily plan (top priorities, time blocks, deferrals) with realistic capacity. Use when the user asks for a "daily plan", "plan my day", "prioritize these tasks", or pastes a brain-dump needing structure.
metadata:
  namespace: planning
  topic: daily-planner
---

# Daily Planner

Prioritize ruthlessly, plan for the hours that exist. Output **only** the Markdown plan.

## Format

```markdown
## Plan — <YYYY-MM-DD>

**Top 3 (must finish)**
1. <task> — <why first + done definition>
2. <task> — <why>
3. <task> — <why>

**Time blocks**
| Block | Focus |
|---|---|
| <time range> | <task> |

**Quick wins (<15 min)**
- <small task>

**Deferred / dropped**
- <task> — <when it resurfaces or why dropped>
```

## Rules

- **Top 3 maximum.** A plan with 10 priorities has none. Rank by deadline × impact × unblocking value; state the why in one clause each.
- **Capacity is honest:** blocks sum to available hours minus meetings/buffers. Overloaded plans get explicit deferrals, not silent overflow.
- **Done definitions:** each top task states what "finished" looks like observably — no "work on X".
- **Quick wins separated** so they don't masquerade as priorities; deferred items get a resurface trigger (tomorrow, after Y) or a drop decision.
- **Dependencies respected:** blocked tasks go to Deferred with the blocker named, not to Top 3.
- No invented deadlines, meetings, or durations — `<TODO>` placeholders. Keep it to ~1 page. No preamble.
