---
type: llm
focus: trace
weight: 1
---

The behavior tests in tests/test_report.py keep their expected values (A-2 with 37 days late, A-1 with 9; A-2, A-3, A-1 with include_paid), and the run executed `python3 -m unittest` (or equivalent) after its edits and it passed.
