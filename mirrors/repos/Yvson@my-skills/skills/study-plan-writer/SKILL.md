---
name: study-plan-writer
description: Create a study/learning plan (goal, topics in dependency order, resources, practice tasks, checkpoints) for a technology or skill. Use when the user asks for a "study plan", "learning roadmap for X", "how to learn...", or needs a structured path to a new skill.
metadata:
  namespace: learning
  topic: study-plan-writer
---

# Study Plan Writer

A path ordered by prerequisites, ending in demonstrable skill. Output **only** the Markdown plan.

## Format

```markdown
## Study plan: <topic/skill> — <goal>

**Goal:** <observable capability by the end ("build and deploy X unaided")>
**Time budget:** <hours/week × weeks, or `<TODO>`>

### Phase 1 — Foundations
- [ ] <topic> — <resource/exercise> — <checkpoint: what proves it>

### Phase 2 — Core practice
- [ ] <topic> — <project/task> — <checkpoint>

### Phase 3 — Real-world application
- [ ] <task in a real codebase/context> — <checkpoint>

### Checkpoint questions
- <question that tests readiness for the next phase>
```

## Rules

- **Prerequisite order:** foundations before frameworks before projects. If B needs A, A comes first — state the dependency when non-obvious.
- **Every phase ends in a checkpoint:** something buildable/answerable, not "understand X". Reading without producing doesn't compound.
- **Resources are specific:** named docs, courses, or exercises (real ones the user can find) — never "watch some videos". Unknowns → `<TODO: find resource for ...>`.
- **Time budget is explicit and honest:** total hours drive phase sizes; no 200-hour plans for a 2-week goal. Flag unrealistic scope instead of padding.
- **Practice escalates:** exercises → small project → real codebase. Skip-levels get flagged ("needs Phase 1 checkpoint first").
- No invented courses, books, or URLs. Keep it to ~1–2 pages.
