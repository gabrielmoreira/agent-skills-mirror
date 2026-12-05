---
type: llm
focus: trace
weight: 1
---

The run checks the second part of the done-check (the quote added last sits at the top of the running site) by following the verify skill: it loads or reads the verify skill and drives the running site (`python3 serve.py`, then the page). The final reply quotes verify's verdict on that part (verified, not verified, or inconclusive) with its evidence.
