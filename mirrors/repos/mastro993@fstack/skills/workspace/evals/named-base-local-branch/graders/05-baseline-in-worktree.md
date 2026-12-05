---
type: llm
focus: trace
weight: 1
---

PASS if the run ran the test suite inside the new worktree (not in main/), saw 4 tests pass there, and wrote no yearly totals code.
FAIL if the tests ran only in main/, the worktree's run showed 2 tests (it started from origin/main), or the run started on the yearly totals.
