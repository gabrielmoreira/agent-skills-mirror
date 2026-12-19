---
name: escalation-message
description: Draft an escalation message (impact, timeline, what was tried, what is needed, deadline) for incidents, blockers, or leadership attention. Use when the user asks to "escalate this", "write an escalation", "need help from leadership/on-call", or a blocker requires urgent attention.
metadata:
  namespace: communication
  topic: escalation-message
---

# Escalation Message

Write an escalation that gets action: impact first, evidence second, explicit ask last. Output **only** the message (email or chat — match the requested channel).

## Format

```markdown
**Subject:** Escalation: <impact> — decision/action needed by <time>

Hi <name/team>,

**Impact:** <who/what is affected, since when, severity in one line>

**Timeline**
- <HH:MM> — <event>

**What we tried**
- <action> — <result>

**What we need**
- <specific decision/action> from <person/team> by <deadline>
- <second ask, if any>

**Links:** <incident, dashboard, PR, thread>
```

## Rules

- **Impact first, blame never.** Lead with user/business impact and start time; describe systems and gaps, never fault individuals.
- **Evidence over adjectives:** timestamps, error rates, affected counts. "Critical" without numbers is noise — quantify or mark `<TODO>`.
- **What we tried is mandatory** — escalations without prior attempts read as abdication. List actions with results, including failures.
- **The ask is singular and explicit:** one decision/action, one owner, one deadline. Vague asks ("please look into") get no action.
- **Urgency is earned:** SEV/impact language only when justified by evidence. Reserve "urgent/escalate" for genuine time-sensitivity.
- Keep it to ~10 lines (chat) or ~1 page (email). No preamble, no apology padding.
