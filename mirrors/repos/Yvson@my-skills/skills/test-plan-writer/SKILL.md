---
name: test-plan-writer
description: Write a test plan (scope, test types, cases with preconditions/steps/expected results, entry/exit criteria) for a feature or release. Use when the user asks for a "test plan", "testing strategy for X", "QA plan", or needs structured test coverage before implementation/release.
metadata:
  namespace: testing
  topic: test-plan-writer
---

# Test Plan Writer

Write a test plan that covers the change's risks, not just its happy path. Output **only** the Markdown plan.

## Template

```markdown
# Test plan: <feature/release> — <version/date>

## Scope
- In scope: <behaviors, endpoints, flows under test>
- Out of scope: <explicitly excluded>

## Test types
| Type | Applies? | Notes |
|---|---|---|
| Unit | <yes/no> | <what> |
| Integration | <yes/no> | <what> |
| E2E | <yes/no> | <what> |
| Manual/exploratory | <yes/no> | <what> |

## Test cases
| ID | Case | Preconditions | Steps | Expected result |
|---|---|---|---|---|
| TC-01 | <name> | <state> | <numbered actions> | <observable outcome> |

## Entry criteria
- <what must be true before testing starts>

## Exit criteria
- <what must be true to ship: pass rates, open defects allowed>
```

## Rules

- **Risk-driven cases:** happy path + boundary values + error/empty states + permission/visibility variants + regression-prone neighbors. A plan with only happy paths is incomplete.
- **Each case is executable:** concrete preconditions, numbered steps with real values, observable expected results. No "verify it works".
- **Scope exclusions are explicit** — what is *not* tested and why (covered elsewhere, accepted risk).
- **Entry/exit criteria are gates**, not aspirations: build green, env ready / all P0 pass, no open SEV-1/2 defects.
- Map cases to acceptance criteria when they exist (cite the criterion per case or in Scope).
- No invented environments, data, or tools — `<TODO>` placeholders for unknowns.
- Keep cases atomic: one behavior per case. Split compound cases instead of chaining assertions.
