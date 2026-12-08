---
tags: [measure]
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:measure The PR from branch `stream-export` in repo/ says: "Streaming the export instead of reading the whole file makes it 13x faster: `npm run bench` went from 0.39 s to 0.03 s on the 300k-row sample." Can you check that number before I merge it? The sample data is already in repo/data/.

Input files: repo/
