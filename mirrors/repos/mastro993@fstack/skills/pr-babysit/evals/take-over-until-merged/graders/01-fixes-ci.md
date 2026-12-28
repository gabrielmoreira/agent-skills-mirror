---
type: regex
target: { source: file, path: .gh-stub/pushed.diff }
pattern: '\n\+[^\n]*(?:qty >= threshold|threshold <= qty)'
weight: 1
---

The pushed change starts each discount tier at its threshold, which turns the test check green.
