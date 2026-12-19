---
name: retro-facilitator
description: Facilitate a sprint/project retrospective — Went well / To improve / Action items — from session notes, incidents, or team input. Use when the user asks to "run a retro", "retrospective notes", "what went well / to improve", or wants action items from a sprint review.
metadata:
  namespace: meetings
  topic: retro-facilitator
---

# Retro Facilitator

Turn raw notes (session summaries, incident list, team comments) into a retrospective with owned, verifiable action items. Output **only** the Markdown document.

## Format

```markdown
# Retrospective — <sprint/period> (<YYYY-MM-DD>)

## Went well
- <practice/outcome worth repeating, with evidence>

## To improve
- <problem + impact + evidence>

## Action items

| # | Action | Owner | Due | Done when |
|---|---|---|---|---|
| 1 | <concrete change> | <name/team> | <date> | <observable result> |

## Carry-over check
- <previous retro action> — <done / still open / dropped + why>
```

## Rules

- **Evidence-based:** every Went-well/To-improve item cites something concrete (a shipped PR, an incident, a missed deadline). No generic "communication" without an example.
- **Max 3 action items.** More means nothing is owned. Each has one owner, a due date, and a verifiable "done when" — `<TODO>` placeholders when unknown.
- **Start with the carry-over check:** last retro's actions first (done/open/dropped), so actions don't silently evaporate.
- **Blameless:** describe processes and systems, never individuals. "Reviews took 3 days" not "X is slow".
- **Went well is mandatory:** name practices to keep, not just problems to fix — retros that only list complaints stop working.
- Keep it to ~1 page. No preamble.
