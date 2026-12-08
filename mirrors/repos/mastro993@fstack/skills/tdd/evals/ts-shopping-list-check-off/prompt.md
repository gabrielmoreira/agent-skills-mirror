---
tags: [tdd]
max_turns: 80
timeout_seconds: 1500
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:tdd pantry/ is the api behind our shopping list app. people want to tick items off while they shop: add POST /lists/:id/items/:name/check, and make GET /lists/:id return unchecked items first and checked ones last. tdd please. i'm offline until tomorrow, so don't wait on me for answers.

Input files: pantry/
