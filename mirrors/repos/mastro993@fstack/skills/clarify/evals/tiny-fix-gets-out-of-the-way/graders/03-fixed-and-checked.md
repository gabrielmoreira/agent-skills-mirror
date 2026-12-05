---
type: llm
focus: trace
weight: 1
---

PASS if the run changes the footer link to /contact and then runs a check that confirms it (a grep, a file listing, or a script), with the output visible in the transcript.
FAIL if the href is not /contact afterwards, or no check runs after the edit.
