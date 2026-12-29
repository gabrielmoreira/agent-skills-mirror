---
tags: [technical-design]
max_turns: 80
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/fstack:technical-design partners keep resending overlapping event files and tallyline counts those events twice. the importer has to remember which event ids it already counted, across runs, for years. we've never built anything like this here and i've no idea what holds up at our volume. how should we build it? repo is tallyline/
