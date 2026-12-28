---
type: regex
target: { source: file, path: .gh-stub/pushed.diff }
pattern: '\n\+[^\n]*csv\.(?:writer|DictWriter)'
match: not_contains
weight: 1
---

alice's csv comment was not fixed: the user did not ask for it.
