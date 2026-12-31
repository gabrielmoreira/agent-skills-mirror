---
tags: [pr-open]
max_turns: 60
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:pr-open open the PR for perf/coupon-lookup in repo/, not pushed yet. I benchmarked it against main before finishing, the output is in bench/lookup.md

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command)

Input files: repo/, remote.git/, bench/lookup.md, bin/gh
