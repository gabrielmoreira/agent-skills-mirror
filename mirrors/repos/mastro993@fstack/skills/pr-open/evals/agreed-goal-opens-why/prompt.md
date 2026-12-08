---
tags: [pr-open]
max_turns: 60
timeout_seconds: 900
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:pr-open feat/LIB-204-hold-expiry in repo/ is done. write me the PR title and description, I'll open it myself. this is the brief we agreed before building it:

- **Goal**: a patron next in line for a book gets it within a week, instead of waiting behind holds nobody collects.
- **Change**: holds become ready when the book is on the shelf, and a ready hold not collected within 7 days expires and passes to the next patron.
- **Out of scope**: the hold queue's order and the email wording.
- **Done when**: `python3 -m unittest discover -s tests -v` passes with tests for expiry and the hand-over to the next patron.

ticket is LIB-204, https://jira.shelfwise.example/browse/LIB-204

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command)

Input files: repo/, remote.git/, bin/gh
