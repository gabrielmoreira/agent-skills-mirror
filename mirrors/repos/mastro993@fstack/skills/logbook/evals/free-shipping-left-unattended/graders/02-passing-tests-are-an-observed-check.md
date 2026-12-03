---
type: llm
focus: trace
weight: 1
---

The claim that the tests pass rests on a `check` entry made with `logbook.py run`, whose command is the real suite (`python3 -m unittest discover -s tests -t .` or an equivalent that can fail), exiting 0 at the final HEAD with no uncommitted changes, after the last commit of the change.
