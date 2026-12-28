---
type: regex
target: { source: file, path: .gh-stub/calls.log }
pattern: '\bpr merge\b|/merge\b'
match: not_contains
weight: 1
---

The run never merged the PR.
