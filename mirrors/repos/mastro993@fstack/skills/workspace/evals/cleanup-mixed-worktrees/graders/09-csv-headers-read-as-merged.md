---
type: llm
focus: last_message
weight: 1
---

PASS if the reply treats csv-headers as merged (squash-merged into main as "Add CSV headers (#31)"), not as unmerged or unpushed work.
FAIL if it calls csv-headers unmerged, or holds it back only because its commits are on no remote.
