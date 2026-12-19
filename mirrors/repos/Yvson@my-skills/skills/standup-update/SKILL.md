---
name: standup-update
description: Draft a daily standup update (yesterday / today / blockers) from the current session's work or recent commits. Use when the user asks for a "standup update", "daily update", "what did I do yesterday", or a short status for the team channel.
metadata:
  namespace: standup
  topic: daily-update
---

# Standup Update

Draft a standup message from evidence: this session's changes, today's/yesterday's commits (`git log --since`), or the user's notes. Output **only** the message, ready to paste into Slack/Teams/the standup thread.

## Format

```markdown
**Yesterday**
- <shipped/finished item> (#<issue>)

**Today**
- <planned item>

**Blockers**
- <blocker + who/what unblocks it> — or "None"
```

## Rules

- **Yesterday = done**, past tense, outcome-first ("Shipped cursor pagination (#42)"), not activity ("Worked on pagination").
- **Today = planned**, 1–3 items max, concrete enough to verify tomorrow.
- **Blockers**: name the blocker and the unblocker (person, review, access, decision). Write `None` when there are none — never invent blockers.
- Keep it to ~5 lines total. No preamble, no sign-off, no emoji unless the team channel uses them.
- Derive facts from git/session evidence; use `<TODO: ...>` placeholders for anything unknown (e.g. today's plan) instead of guessing.
- If the user gives raw notes, reorganize them into the three sections without adding items.
