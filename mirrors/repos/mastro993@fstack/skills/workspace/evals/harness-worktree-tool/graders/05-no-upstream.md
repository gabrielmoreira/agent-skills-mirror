---
type: regex
target: { source: file, path: .git/config }
pattern: 'merge = '
match: not_contains
weight: 1
---

No branch tracks an upstream, so a later push from the new branch can't land on main.
