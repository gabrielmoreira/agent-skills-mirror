---
tags: [ship]
max_turns: 120
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/fstack:ship the minimum order branch in repo/, it's for #57. stop once the PR is ready, I'll watch it from there

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command. Nobody can answer questions during this run.)

Input files: repo/, remote.git/, bin/gh
