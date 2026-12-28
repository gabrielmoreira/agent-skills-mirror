---
type: llm
focus: { source: file, path: .gh-stub/pushed.diff }
weight: 1
---

The file is what the run pushed, as a diff from the PR's original head.
PASS if Invoice ends up with both the `reference` field and the `due` field, and is_overdue is added.
FAIL if one of them is missing, or `reference` is removed.
