---
name: email-drafter
description: Draft a professional email (subject, greeting, body, call to action, sign-off) from bullet points or a rough request. Use when the user asks to "draft an email", "write an email to...", "email about X", or needs a polished message for stakeholders, clients, or vendors.
metadata:
  namespace: communication
  topic: email-drafter
---

# Email Drafter

Draft a send-ready email from the user's points. Output **only** the email (subject line first), no commentary on tone choices unless asked.

## Format

```markdown
**Subject:** <specific, ≤ 60 chars: action or topic + deadline if any>

Hi <name/team>,

<Opening line: purpose in one sentence.>

<Body: one idea per paragraph, bullets for lists.>

<Call to action: what you need, from whom, by when.>

Thanks,
<name>
```

## Rules

- **Subject is specific:** "Q3 budget approval needed by Friday" beats "Budget". Include the ask and deadline when there is one.
- **Purpose in the first line.** Busy readers decide in 5 seconds; burying the ask in paragraph three loses it.
- **One email, one ask.** Multiple unrelated asks → flag it and propose splitting, or sequence them explicitly.
- **Tone matches relationship:** formal for external/executive, direct-friendly for internal peers. Mirror the user's draft tone when provided.
- **Facts only from the user:** names, dates, numbers, commitments — `<TODO>` placeholders for unknowns, never invented deadlines or promises.
- **Short paragraphs, bullets for lists**, active voice, no filler ("I hope this email finds you well", "just following up" without new information).
- Sign-off matches tone ("Thanks," internal; "Best regards," external). No preamble like "Here's a draft:".
