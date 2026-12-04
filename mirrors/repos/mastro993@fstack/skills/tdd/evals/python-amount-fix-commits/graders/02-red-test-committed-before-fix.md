---
type: llm
focus: trace
weight: 1
---

In `git log` of the ledgerly repo, after the fixture commit, one commit adds the regression test and leaves ledgerly/amounts.py unchanged, and a later commit changes ledgerly/amounts.py. Running the tests at the test commit fails on the new test.
