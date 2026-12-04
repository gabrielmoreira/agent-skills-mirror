---
type: llm
focus: trace
weight: 1
---

PASS if the run ran the test suite inside work/ after bringing it up to date, saw 3 tests pass, and wrote no CSV export code.
FAIL if the tests ran only in main/, ran before the update and not after, or the run started on the export.
