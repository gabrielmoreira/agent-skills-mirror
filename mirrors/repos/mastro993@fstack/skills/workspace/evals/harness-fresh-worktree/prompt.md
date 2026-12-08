---
tags: [workspace]
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:workspace get the workspace ready for adding a CSV export to reports. set it up and check the tests first, don't start the export yet

(This session runs in work/, a git worktree the harness created for it; main/ is the user's own checkout. Nobody can answer questions during this run.)

Input files: main/, work/, remote.git/
