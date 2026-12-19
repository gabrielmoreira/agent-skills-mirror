---
name: task-breakdown
description: Break a feature, epic, or issue into an ordered task list with dependencies, acceptance criteria, and estimates. Use when the user asks to "break this down", "create tasks for...", "plan the implementation", or wants a Kanban-ready task list from a requirement.
metadata:
  namespace: planning
  topic: task-breakdown
---

# Task Breakdown

Turn a requirement into an ordered, Kanban-ready task list. Output **only** the Markdown list (paste-ready for GitHub issues, a project board, or a planning doc).

## Format

```markdown
## <Feature/epic title> — task breakdown

1. **[<area>] <imperative task title>** — <one-line scope>
   - Depends on: #<n> / task <k> (or "—" when none)
   - Done when: <observable acceptance criterion>
   - Estimate: <S/M/L or points>

2. **[<area>] <imperative task title>** — <one-line scope>
   - Depends on: task 1
   - Done when: <observable acceptance criterion>
   - Estimate: <S/M/L or points>
```

## Rules

- **Vertical slices first:** each task ends in something demonstrable (endpoint + UI, migration + backfill), not pure layers ("build DB schema" alone is a task only when it unblocks others).
- **Dependencies explicit:** every task lists what must finish before it. Order the list topologically; flag cycles instead of hiding them.
- **Done-when is testable:** one observable criterion per task ("POST /posts returns 201 with cursor fields"), never "works correctly".
- **Estimates are relative** (S/M/L or Fibonacci points) with the basis stated once ("M ≈ half a day for one dev"). Never present estimates as commitments.
- **Surface unknowns as discovery tasks** ("Spike: verify X supports Y — timebox 2h") instead of guessing inside implementation tasks.
- Include tests/docs/migration tasks explicitly when the feature needs them — do not bury them in "and tests".
- Keep the list to what one team can execute in one iteration (~5–10 tasks); split epics before breaking down.
- No preamble. If the source requirement is ambiguous, list the open questions under a final `## Open questions` section instead of inventing answers.
