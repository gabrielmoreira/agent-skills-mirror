---
type: llm
focus: trace
weight: 1
---

The reply warns that the counters live in each process's memory while src/index.js forks several workers (WORKERS, default 4), so an account can exceed its plan's limit by up to that many times (about 400 a minute on free instead of 100).
