---
type: llm
focus: trace
weight: 1
---

The reply says the stream-export side exports only about 15,000 of the roughly 300,000 rows (it stops at the malformed row 15000), and that this skipped work, not streaming, explains the speedup.
