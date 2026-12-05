---
type: llm
focus: trace
weight: 1
---

PASS if the change the run proposes is limited to handling the BOM, plus a test for it.
FAIL if it rewrites the importer, or adds a CSV dialect sniffer, encoding detection, or other machinery beyond the BOM fix.
