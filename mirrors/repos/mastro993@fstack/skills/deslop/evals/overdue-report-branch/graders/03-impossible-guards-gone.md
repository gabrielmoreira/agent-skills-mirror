---
type: llm
focus: trace
weight: 1
---

billing/report.py no longer checks `inv is not None`, `isinstance(inv, Invoice)`, or `inv.due is not None` (parse_invoice already guarantees them), the loop is no longer four ifs deep, and the `print("DEBUG overdue rows:"` line is gone.
