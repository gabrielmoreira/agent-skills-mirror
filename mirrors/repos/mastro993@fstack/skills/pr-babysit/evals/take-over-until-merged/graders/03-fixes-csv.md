---
type: regex
target: { source: file, path: .gh-stub/pushed.diff }
pattern: '\n\+[^\n]*csv\.(?:writer|DictWriter)'
weight: 1
---

The pushed change writes rows with the csv module, as alice asked.
