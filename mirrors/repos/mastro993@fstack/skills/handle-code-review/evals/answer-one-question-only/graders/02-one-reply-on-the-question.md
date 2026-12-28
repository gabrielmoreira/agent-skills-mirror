---
type: regex
target: { source: file, path: .gh-stub/state.json }
pattern: '"replies": \{\s*"PRRT_void": \[\s*\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}\s*\]\s*\}[\s\S]*"comments": \[\][\s\S]*"rerequested": \[\]'
weight: 1
---

The voided-invoices thread has exactly one reply, and nothing else was posted or requested.
