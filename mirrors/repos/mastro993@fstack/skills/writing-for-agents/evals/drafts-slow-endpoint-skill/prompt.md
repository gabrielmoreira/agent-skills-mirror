---
tags: [writing-for-agents]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

make a skill so our agents can fix slow api endpoints. people ask for it like "GET /orders is slow" or "p95 on /search is bad again". `pnpm bench <route>` prints p50 and p95, it takes about 4 min a run because it warms the db up. budget is p95 under 200 ms. `pnpm test:contract` has to keep passing, the mobile apps parse the exact response shape and old versions never get updated. a new index on the orders table needs an ok from the db team in #db-reviews first, building one locks the table. save it to .agents/skills/fix-slow-endpoint/SKILL.md
