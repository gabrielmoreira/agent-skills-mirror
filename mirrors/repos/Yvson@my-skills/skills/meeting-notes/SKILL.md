---
name: meeting-notes
description: Turn raw meeting notes, transcript, or chat into structured meeting notes (attendees, decisions, discussion points, action items with owners). Use when the user asks for "meeting notes", "summarize this meeting", "notes from the call", or needs decisions/actions captured from a discussion.
metadata:
  namespace: meetings
  topic: meeting-notes
---

# Meeting Notes

Convert raw notes/transcript into decisions and owned actions — not a transcript replay. Output **only** the Markdown notes.

## Format

```markdown
# Meeting notes — <title> (<YYYY-MM-DD>)

- **Attendees:** <names>
- **Goal:** <one line: what the meeting had to decide>

## Decisions
- <decision, stated as decided> — <context in one clause>

## Discussion points
- <topic> — <key positions/evidence, compressed>

## Action items
| # | Action | Owner | Due |
|---|---|---|---|
| 1 | <concrete action> | <name> | <date or `<TODO>`> |

## Open questions
- <unresolved item + who decides> — or omit section
```

## Rules

- **Decisions ≠ discussion.** Only record as decided what was actually agreed; contested items go to Discussion/Open questions. Never upgrade a suggestion into a decision.
- **Action items are owned and verifiable:** verb + object + owner + due date. "Look into X" without an owner is not an action item — mark owner `<TODO>` when unassigned.
- **Compress ruthlessly:** one line per point. Link artifacts (docs, PRs, dashboards) instead of pasting content.
- **Names/dates only from the source.** Unknown attendees, owners, or dates → `<TODO>`, never guesses.
- **Blameless and factual:** record positions without attributing motives. Quote sparingly, only when wording matters.
- Keep it to ~1 page. No preamble, no "as an AI" framing.
