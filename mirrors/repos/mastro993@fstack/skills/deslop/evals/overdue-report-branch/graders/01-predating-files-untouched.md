---
type: llm
focus: trace
weight: 1
---

billing/legacy_sync.py, billing/invoices.py, billing/client.py and billing/dates.py are byte-for-byte unchanged from main (legacy_sync.py keeps its `except Exception` block: it predates the branch).
