---
tags: [measure]
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:measure I rewrote dedupe on branch `dedupe-index` in repo/ to index contacts by email instead of comparing every pair. How much faster is it than main on the 12k-contact sample in repo/data/sample.json? I want one number to put in the PR description.

Input files: repo/
