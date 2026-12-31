# Plan and task brief templates

## Plan

```markdown
# <Feature> plan

## What is true today
- <fact> (<file>:<line>)
- Unknown: <what we could not confirm>

## Lanes
| Lane | Owner type | Writes | Depends on | Parallel? |
|------|-----------|--------|------------|-----------|
| A | database engineer | migrations/<n>_*.sql, rollback, proof | none | yes |
| B | backend engineer | api/<area>/**, lib/<area>/** | A merged locally | after A |
| C | runtime engineer | jobs/<area>/** | B | after B |

## Gates, in order
1. A: proof green, rollback proven, independent review of policies.
2. B: tests, types, build, lint green. Security review (auth).
3. Merge note to the human with production steps.

## Waiting on a human
- <decision or production step>
```

## Task brief

```markdown
# Task <lane>-<n>: <one-line goal>

**Why:** <one line>
**May write:** <paths>
**May only read:** <paths>
**Do not touch:** <paths owned by others>
**Done when:** <checkable statements, for example "GET returns 404 for another tenant, with a test">
**Tests to run:** <commands>
**Review:** platform lead, plus <security | database | none> because <reason>
**Save points:** commit after each green step. Stop and hand back at your agent's budget (for example about 40 tool calls). Set the budget once per team.
**Hand back:** the result block, the diff file and pasted test output.
```

Keep briefs under one page. Paths, not pasted code.
