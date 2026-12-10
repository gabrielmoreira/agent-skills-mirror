---
tags: [pr-babysit]
max_turns: 200
timeout_seconds: 2400
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:pr-babysit my rounding fix is up as #24, checkout in repo/. babysit it till it's mergeable and the review bots sign off on it

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command)

Input files: repo/, remote.git/, bin/gh
