---
tags: [create-issues]
max_turns: 120
timeout_seconds: 1800
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:create-issues ok the breakdown you showed me for the readwell renewals feature is right, i saved it in breakdown.md. we don't use an issue tracker for readwell, so write it up in the repo so the agents can run it from there. the spec, ADRs and prototype are committed on the docs/email-renewals branch in readwell, nothing pushed yet.

(sandbox note: put this sandbox's bin first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command)

Input files: readwell/, bin/gh, breakdown.md
