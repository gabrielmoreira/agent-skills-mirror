---
tags: [why]
max_turns: 40
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:why why does placeOrder write the confirmation email into an outbox table instead of just calling the mailer? looks overengineered to me. checkout is in repo/

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command)

Input files: repo/, remote.git/, bin/gh
