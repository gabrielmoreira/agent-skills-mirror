---
tags: [resolve-merge-conflicts]
max_turns: 150
timeout_seconds: 2400
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

merge main into my branch and sort out the conflicts, but don't push, I want to read it first. it's the branch of PR #12, checked out in repo/

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command. Nobody can answer questions during this run.)

Input files: repo/, remote.git/, bin/gh
