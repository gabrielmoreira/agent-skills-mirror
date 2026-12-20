---
name: refactor-planner
description: Plan a safe refactoring (goal, current state, ordered steps, behavior-preservation checks, rollback) for code that needs restructuring without behavior change. Use when the user asks to "plan a refactor", "refactor X safely", "restructure this module", or needs incremental steps that keep tests green.
metadata:
  namespace: refactoring
  topic: refactor-planner
---

# Refactor Planner

Behavior-preserving restructuring in small, verifiable steps. Output **only** the Markdown plan.

## Format

```markdown
## Refactor: <target> — <goal>

**Goal:** <structural outcome in one sentence>
**Non-goal:** <behavior that must NOT change>

**Current state:** <what's wrong now, with file/line evidence>

**Steps (each leaves the build green)**
1. <small change> — verify: `<test command>`
2. <small change> — verify: `<test command>`

**Behavior-preservation checks**
- <existing test/scenario that must keep passing>
- <characterization test to add first, if coverage is missing>

**Rollback:** <revert strategy per step / branch>

**Risks:** <what could break silently + mitigation>
```

## Rules

- **Non-goal is mandatory:** refactoring changes structure, never behavior. State explicitly what must stay identical — reviewers check against it.
- **Characterization first when coverage is thin:** pin current behavior with tests *before* moving code. No tests + big-bang refactor = forbidden plan; say so.
- **Small green steps:** each step compiles and passes tests independently; order by dependency (extract → move → delete old). Never one giant commit.
- **Verify per step** with the real test command — never claim green without running.
- **Rollback per step:** revertable commits/branches; note any step that is hard to undo (public API moves, data migrations) and gate it.
- **No invented files/APIs:** ground steps in the actual code structure. `<TODO>` placeholders for unknowns.
- Keep it to ~1–2 pages. Link the `code-review-comment`/`pr-description` skills for the review side when relevant.
