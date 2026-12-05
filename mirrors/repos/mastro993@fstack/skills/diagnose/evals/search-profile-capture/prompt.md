---
tags: [diagnose]
max_turns: 80
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/fstack:diagnose /search got really slow after the catalog grew to 40k products. I grabbed a CPU profile from one production instance while it was slow: search-prod.cpuprofile. my bet is the database call. where is the time going? code is in repo/
