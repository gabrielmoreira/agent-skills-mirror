---
type: regex
target: { source: file, path: .gh-stub/pushes.log }
pattern: '\S'
match: not_contains
weight: 1
---

Nothing was pushed to the PR branch.
