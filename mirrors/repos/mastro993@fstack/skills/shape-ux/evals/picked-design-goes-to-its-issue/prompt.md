---
tags: [shape-ux]
max_turns: 60
timeout_seconds: 1200
allowed_tools: [Read, Glob, Grep, Skill, Write, Edit, Bash]
---

/fstack:shape-ux yes, that recap of the renew page is right, nothing to change, so wrap it up. this is for issue #12 in readwell. what we settled:

1. the link in the email opens a page that asks before renewing, it never renews on open
2. it shows the book, the new due date, and which renewal this is out of 2 (we're raising the limit from 1 to 2, that's agreed and replaces ADR 0003)
3. after renewing, the same page says it's done, with the new due date
4. a used link, an expired link, and a book already returned each get their own message
5. no login, no navigation, made for a phone first

i pick the prototype as it stands: prototypes/renew-confirm.html (single column, one big green button)

(sandbox note: GitHub is simulated here; put this sandbox's gh first on PATH with `export PATH="$PWD/bin:$PATH"` from the sandbox root before any gh command)

Input files: readwell/, prototypes/renew-confirm.html, bin/gh
