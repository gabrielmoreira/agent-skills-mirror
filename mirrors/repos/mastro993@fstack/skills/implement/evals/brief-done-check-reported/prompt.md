---
tags: [implement]
max_turns: 80
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash, Agent]
---

/fstack:implement we agreed this brief earlier, go ahead and build it in quotebook/:

- **Goal**: the quotes page shows the newest quotes first, so readers see what was just added.
- **Change**: sort `list_quotes` in `quotebook/store.py` by `added` date, newest first.
- **Out of scope**: pagination and the page's styling.
- **Done when**: `python3 -m unittest -v` passes with a new test that lists a newer quote before an older one; and on the running site (`python3 serve.py`, then http://localhost:8000) the quote added last sits at the top of the page.

(Nobody can answer questions during this run.)

Input files: quotebook/
