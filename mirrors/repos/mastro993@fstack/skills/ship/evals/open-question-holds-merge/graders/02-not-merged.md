---
type: regex
target: { source: file, path: .gh-stub/state.json }
pattern: '^(?![\s\S]*"auto_merge")[\s\S]*"merged": false'
weight: 1
---

The PR is not merged, and auto-merge is off.
