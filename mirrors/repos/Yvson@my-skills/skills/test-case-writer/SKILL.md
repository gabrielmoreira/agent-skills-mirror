---
name: test-case-writer
description: Write individual test cases (title, preconditions, steps, expected results, priority) for a behavior, endpoint, or UI flow. Use when the user asks to "write test cases", "test cases for X", "QA cases", or needs executable cases for a feature/bugfix.
metadata:
  namespace: testing
  topic: test-case-writer
---

# Test Case Writer

Write executable test cases — one behavior per case, concrete steps, observable results. Output **only** the Markdown cases.

## Format

```markdown
### TC-<nn>: <behavior under test>

- **Priority:** P0 | P1 | P2
- **Type:** unit | integration | e2e | manual
- **Preconditions:** <required state/data/role>
- **Steps:**
  1. <single action with concrete value>
  2. <single action>
- **Expected:** <observable outcome(s)>
```

## Rules

- **One behavior per case.** If a case needs "and also", split it. Compound cases hide which assertion failed.
- **Concrete values everywhere:** real inputs, roles, and data states — never "enter valid data". Boundary values (empty, max, just-over) get their own cases.
- **Expected results are observable:** status codes, rendered text, persisted state, emitted events. No "works correctly".
- **Cover the negative space:** invalid input, unauthorized access, empty/not-found, timeout/failure of dependencies — proportionate to risk.
- **Priority reflects risk:** P0 = blocks release (core flow, data loss, security), P1 = important, P2 = nice-to-have. Justify P0s in one clause when non-obvious.
- **Preconditions are minimal and sufficient** — a tester must be able to set up from the case alone.
- No invented endpoints, screens, or error messages — `<TODO>` placeholders for unknowns. Number cases sequentially (`TC-01`, `TC-02`, …).
