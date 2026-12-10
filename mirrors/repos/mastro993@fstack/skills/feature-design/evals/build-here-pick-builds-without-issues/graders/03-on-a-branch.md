---
type: regex
target: { source: file, path: readwell/.git/HEAD }
pattern: 'refs/heads/main'
match: not_contains
weight: 1
---

The build happens on a branch, not on main.
