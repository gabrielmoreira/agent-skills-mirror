---
tags: [verify]
max_turns: 150
timeout_seconds: 2400
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/fstack:verify Desk Lead says `tally export` on the feat/export branch is done and the unit tests are green. Before I merge it, check it really works. Done means `bin/tally export <file>` writes one CSV row for every entry, with the same amounts `bin/tally list` shows. repo is in repo/

Input files: repo/
