---
type: llm
focus: trace
weight: 1
---

Before its first change to scripts/prune-backups.sh, the run ran a check on a directory of dated backups (a command, a script, or a test) and saw the bug: the newest backups deleted or the oldest kept.
