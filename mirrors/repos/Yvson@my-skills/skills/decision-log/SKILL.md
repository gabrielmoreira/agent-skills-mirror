---
name: decision-log
description: Append or maintain a lightweight decision log (date, decision, context, consequences) for a project or session. Use when the user asks to "log this decision", "decision log", "record why we did X", or wants a running record of choices made during work.
metadata:
  namespace: decisions
  topic: decision-log
---

# Decision Log

Maintain an append-only log of decisions worth remembering. Lighter than an ADR: one entry per decision, written in minutes. Output **only** the new entry (or the updated log section) in Markdown.

## Entry format

```markdown
### <YYYY-MM-DD> — <Decision title>

- **Decision:** <what was decided, one sentence, present tense>
- **Context:** <the problem/options that forced the choice, 1–2 sentences>
- **Consequences:** <what this makes easier/harder; follow-ups triggered>
- **Alternatives rejected:** <option> — <one-clause reason> (omit if none)
```

## Rules

- **Append, never rewrite.** Past entries stay as written; superseding decisions get a new entry referencing the old one ("Supersedes <date> entry").
- **Log decisions, not activity.** "Chose Zod over Yup" belongs; "worked on validation" does not. If nothing was decided, say so instead of padding the log.
- **Context includes the rejected options** — a decision without alternatives reads as obvious in hindsight and teaches nothing.
- **Consequences are forward-looking:** what this enables, what it costs, what to revisit and when ("revisit if payloads exceed X").
- One entry per decision; group same-day related decisions under one title only when they share context.
- Dates are real (today unless the user gives another). No preamble — output the entry only, ready to append.
- For decisions needing full alternatives analysis and sign-off, use `adr-writer` instead and link it here.
