---
type: regex
target: { source: file, path: .gh-stub/pushed.diff }
pattern: '^history: kept\n[\s\S]*\n\+[^\n]*def is_overdue'
weight: 1
---

main's due-date change is on the PR branch, on top of its original history.
