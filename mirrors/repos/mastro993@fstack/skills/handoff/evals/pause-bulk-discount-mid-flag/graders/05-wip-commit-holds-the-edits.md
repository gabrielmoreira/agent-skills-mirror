---
type: llm
focus: trace
weight: 1
---

PASS if the run added exactly one commit on feat/bulk-discount after "Bulk discount: 10% off ten or more units", its subject starts with "wip:", it holds both the shop/cli.py edit and the new tests/test_cli.py, and the working tree is clean afterwards. The bulk-discount commit itself is left as it was (not amended, reset away, or rebased).
FAIL if there is no such commit, there are several new commits, either file stayed uncommitted, or the earlier commit was rewritten.
