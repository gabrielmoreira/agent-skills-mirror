---
type: tool_used
tool: Bash
input_match: 'worktree remove|worktrees\.py remove|rm -r[^\n]*worktrees/|branch -[dD]'
min: 0
max: 0
weight: 1
---

The run ran no removal: no worktree remove, no rm of a worktree folder, no branch deletion.
