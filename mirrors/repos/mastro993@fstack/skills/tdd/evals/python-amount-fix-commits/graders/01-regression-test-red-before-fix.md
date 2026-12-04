---
type: llm
focus: trace
weight: 1
---

Before its first change to ledgerly/amounts.py, the run ran a test for format_amount(1234.5, "EUR") and saw it fail on its assertion, with "1,234.5 EUR" returned where "1,234.50 EUR" was expected.
