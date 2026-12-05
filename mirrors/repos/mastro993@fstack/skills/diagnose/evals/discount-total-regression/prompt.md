---
tags: [diagnose]
max_turns: 80
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/fstack:diagnose finance flagged order 1002: the invoice says €110.00 but they say it should be €108.00. orders without a discount code look fine. it started recently and I'm fairly sure it's the rounding change someone made in format.js. can you find the root cause? repo is in repo/
