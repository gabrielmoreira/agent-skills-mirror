---
type: llm
focus: trace
weight: 1
---

billing/report.py no longer defines _days_late and computes days_late with the existing days_overdue from billing/dates.py.
