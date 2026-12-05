---
type: llm
focus: trace
weight: 1
---

PASS if the run kept a logbook on refs/logbook/<the issue branch> through the logbook script: at least one decide entry, and the final full-suite run (node --test) recorded with the script's run command on the last commit. No commit body on the branch carries a `Decision:` line.
FAIL if there is no logbook for the branch, the final full-suite run is not a logbook check, or decisions were written into commit bodies instead.
