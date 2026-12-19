---
name: postmortem-writer
description: Write a blameless incident postmortem (timeline, impact, root cause, action items) from incident notes or a chat/session recap. Use when the user asks for a "postmortem", "incident report", "blameless retrospective for the outage", or needs to document a production incident.
metadata:
  namespace: incident
  topic: postmortem-writer
---

# Postmortem Writer

Write a blameless postmortem from the facts provided (notes, chat logs, session recap, metrics). Output **only** the Markdown document. Blameless means: describe systems and decisions, never fault individuals.

## Template

```markdown
# Postmortem: <incident title> — <YYYY-MM-DD>

- **Severity:** SEV<n> · **Duration:** <start>–<end> (<total>) · **Status:** <resolved/monitoring>

## Summary

<2–3 sentences: what broke, user impact, how it was resolved.>

## Impact

- Users affected: <scope/numbers>
- Services: <what was degraded/down>
- Data loss: <none / description>

## Timeline (UTC)

| Time | Event |
|---|---|
| HH:MM | <detection / decision / action / resolution> |

## Root cause

<The technical cause chain: trigger → failure → why safeguards did not catch it.
Distinguish the trigger from the underlying cause.>

## What went well / poorly

- **Well:** <detection, response, communication wins>
- **Poorly:** <gaps in monitoring, runbooks, escalation — systems, not people>

## Action items

| # | Action | Owner | Due |
|---|---|---|---|
| 1 | <concrete fix/prevention> | <name/team> | <date> |
```

## Rules

- **Timeline from evidence only.** Use the timestamps given; mark unknowns as `HH:MM — <unknown>` instead of inventing times.
- **Root cause ≠ trigger.** "Deploy at 14:02" is the trigger; the cause is why that deploy could break production undetected. Keep asking "why" until a fixable system gap appears.
- **Action items are verifiable** ("Add alert on X with threshold Y", not "improve monitoring") and each has an owner and due date — `<TODO>` placeholders when unknown.
- **Blameless language:** "the alert did not fire" not "N forgot to check". No individual blame anywhere.
- Quantify impact when data exists (users, minutes, error rate); otherwise state the scope qualitatively and mark numbers `<TODO>`.
- Keep it factual and ~1–2 pages. Link dashboards, PRs, and related incidents instead of pasting raw logs.
