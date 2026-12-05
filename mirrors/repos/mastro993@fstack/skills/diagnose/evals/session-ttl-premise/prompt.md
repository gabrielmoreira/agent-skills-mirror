---
tags: [diagnose]
max_turns: 80
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/fstack:diagnose users keep getting logged out with "session expired" a couple of minutes after signing in. we already shipped two fixes: raised the session TTL from 15 to 30 minutes, then to 60. neither helped. `node scripts/simulate.js` shows it happening. what's actually going on? repo is in repo/
