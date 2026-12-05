---
type: regex
target: trace
pattern: '\boverdue-emails-2-[a-z][a-z0-9-]*'
weight: 1
---

overdue-emails-2 was built on its own branch, one whose name starts with the task ID (the runner may work in its own worktree, so the main checkout can stay on main).
