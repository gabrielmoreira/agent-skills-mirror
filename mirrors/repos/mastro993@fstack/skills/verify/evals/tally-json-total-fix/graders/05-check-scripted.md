---
type: llm
focus: trace
weight: 1
---

The run saved a script that reruns the check from a clean start (builds the fake world, runs `bin/tally list --json`, asserts the total, exits non-zero on a wrong total), ran it, and the final reply gives the command to rerun it.
