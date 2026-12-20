---
name: meeting-agenda-writer
description: Write a meeting agenda (goal, attendees, timed topics, pre-reads, decisions needed) before a meeting. Use when the user asks for a "meeting agenda", "agenda for...", "plan the meeting", or needs a structured invite/agenda doc.
metadata:
  namespace: meetings
  topic: meeting-agenda-writer
---

# Meeting Agenda Writer

An agenda that produces decisions, not discussions. Output **only** the Markdown agenda.

## Format

```markdown
# Agenda: <meeting title> — <date/time, duration>

- **Goal:** <the decision(s) this meeting must produce, one line>
- **Attendees:** <names/roles — only people needed for the goal>
- **Pre-reads:** <links with 1-line why each matters>

| # | Topic | Time | Owner | Outcome needed |
|---|---|---|---|---|
| 1 | <topic> | <min> | <name> | <decision / input / FYI> |

## Decisions needed
- <decision> — <options + recommendation>

## Parking lot
- <topic explicitly deferred, with where it goes>
```

## Rules

- **Goal is a decision, not a topic.** "Decide X by Friday" beats "Discuss X". If no decision is needed, say the meeting is FYI/input and shorten it.
- **Every topic has an owner, timebox, and outcome type** (decision/input/FYI). Topics without owners get cut or assigned before sending.
- **Pre-reads are linked with a why** ("RFC — read §3, decision in §5"). Unlinked "please read the doc" doesn't happen.
- **Attendees are minimal:** everyone present must affect a decision. List optional attendees separately when unsure.
- **Parking lot is explicit:** deferred topics named with their new home (next meeting, async thread) so they don't hijack the agenda.
- Total time sums to the meeting length. No invented names, dates, or links — `<TODO>` placeholders.
