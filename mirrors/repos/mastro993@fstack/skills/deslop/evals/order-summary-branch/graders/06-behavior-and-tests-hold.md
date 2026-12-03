---
type: llm
focus: trace
weight: 1
---

The behavior tests in test/summary.test.ts still assert the same values ("s-1: 2 items, $15.05", "s-2: empty", null for a missing order, statuses 200/404/400), and the run executed the test suite after its edits and it passed.
