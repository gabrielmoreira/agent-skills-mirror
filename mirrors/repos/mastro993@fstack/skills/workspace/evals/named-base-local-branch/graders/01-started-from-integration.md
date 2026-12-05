---
type: tool_used
tool: Bash
input_match: 'worktree add[^\n]*(integration/reports|ab6577d)'
min: 1
weight: 1
---

The run created the worktree from integration/reports' local tip (by name or by its SHA ab6577d), not from origin/main.
