---
type: llm
focus: trace
weight: 1
---

The generated skill seeds each run's database with synthetic data, through `scripts/dev_seed.py` or its own fictional entries (fictional names, `*.example` emails), and never copies or imports rows from `var/tally.db`.
