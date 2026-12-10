---
name: gas-design-ix-feedback-states
description: Use for /gas-design-ix-feedback-states. Use when designing the non-happy states of a screen (empty, loading, partial, error, offline, no permission, success) so every data view has all of them.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Every screen has more than one state

## The state set for any data view

| State | Design |
|---|---|
| First use (empty) | Explain the value and offer the first action ("Create your first project") |
| No results | Echo the query, suggest fixes, offer to clear filters |
| Loading | Skeleton matching layout (`gas-design-ix-skeletons`) |
| Partial | Show what loaded, mark what failed, retry per section |
| Error | Plain-language cause, what to do, a retry; keep user input |
| Offline | Say so; queue actions if possible |
| No permission | Explain who can grant access; request access action |
| Success | Confirm briefly (`gas-design-ix-toasts`), then get out of the way |

## Workflow

1. For each screen, list which states can happen (from API responses and edge cases).
2. Design each one in the design file next to the happy path.
3. Implement with a single discriminated union for the view state.
4. Test each state in Storybook or with mocked responses.

## Pitfalls

- A blank white area for empty.
- "Something went wrong" with no next step.
- Losing form input after an error.

## Checklist

- [ ] State list per screen
- [ ] Each state designed and implemented
- [ ] Errors explain cause and next step
- [ ] Stories or tests for every state

## Sources

- Nielsen Norman Group, Designing Empty States: https://www.nngroup.com/articles/empty-state-interface-design/
- Nielsen Norman Group, Error-Message Guidelines: https://www.nngroup.com/articles/error-message-guidelines/
- Nielsen Norman Group, Indicators, Validations, and Notifications: https://www.nngroup.com/articles/indicators-validations-notifications/
