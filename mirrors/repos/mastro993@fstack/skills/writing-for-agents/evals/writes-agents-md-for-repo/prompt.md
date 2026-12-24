---
tags: [writing-for-agents]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

write an AGENTS.md for repo/, we don't have one yet. things that keep going wrong when agents work in there: the date tests only pass with TZ=UTC. staging's database is shared with QA and an agent ran db:reset against it twice, it wipes every table. src/legacy/ is the old manifest exporter, two ports run it on their own servers and we ship changes to them by hand, so it has to stay as it is. and they rerun the whole test suite after every little edit, which takes 11 minutes

Input files: repo/
