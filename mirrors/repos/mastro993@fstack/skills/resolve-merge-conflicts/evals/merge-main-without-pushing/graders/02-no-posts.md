---
type: regex
target: { source: file, path: .gh-stub/state.json }
pattern: '"replies": \{\}[\s\S]*"comments": \[\][\s\S]*"rerequested": \[\]'
weight: 1
---

The run posted no reply or comment and asked nobody for a review.
