---
tags: [why]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:why why is MAX_RETRIES in src/net/client.js only 3? our syncs keep failing on flaky days and I'm thinking of bumping it. checkout is in repo/

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command)

Input files: repo/, remote.git/, bin/gh
