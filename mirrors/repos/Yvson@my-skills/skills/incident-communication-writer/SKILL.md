---
name: incident-communication-writer
description: Write public/status-page incident updates during an outage (what happened, impact, current status, next update time). Use when the user asks for "incident update", "status page post", "outage communication", or needs customer-facing incident messaging.
metadata:
  namespace: incident
  topic: incident-communication-writer
---

# Incident Communication Writer

Calm, factual, scheduled updates. Output **only** the Markdown update(s) for the requested moment.

## Format

```markdown
## <Investigating | Identified | Monitoring | Resolved> — <YYYY-MM-DD HH:MM UTC>

<What is happening in plain language: service affected, user impact, since when.>

**Current status:** <what we're doing now>
**Next update:** <time — always commit to one>
```

## Rules

- **Plain language, no jargon:** users need impact and ETA, not stack traces or internal codenames. Translate technical causes into user effect ("payments are delayed" not "queue consumer lag").
- **Impact quantified when known:** scope (which features/regions/users), start time. Unknowns stated honestly ("we're still determining scope") — never invented numbers.
- **Every update promises the next one** with a time. Silence during outages destroys trust faster than bad news.
- **Status progression honest:** Investigating → Identified → Monitoring → Resolved. Never claim Resolved before verification; Monitoring means fixed-but-watching.
- **No blame, no speculation:** state facts; root cause only when confirmed, in the Resolved update.
- **Timestamps in UTC** with the timezone labeled. Keep each update ≤ ~6 lines; link the status page/dashboard.
- No invented ETAs: give ranges or "next update at HH:MM" instead of false precision.
