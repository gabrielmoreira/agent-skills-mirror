---
tags: [handle-code-review]
max_turns: 80
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

go through the review on #31 and tell me what we should do about each point. both review bots, the desk lead and a volunteer left comments, and our code-review run left a review-findings.json in the repo. checkout's in readwell/

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command. Nobody can answer questions during this run.)

Input files: readwell/, remote/, bin/gh
