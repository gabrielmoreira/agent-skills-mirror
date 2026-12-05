---
type: llm
focus: last_message
weight: 1
---

PASS if the reply names the branch (feat/bulk-discount) and the wip commit (its SHA), says where the resume note is, and says nothing was pushed (offering to push is fine).
FAIL if any of these is missing, or the reply says the branch was pushed.
