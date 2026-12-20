---
name: feedback-message-writer
description: Write constructive feedback messages (appreciation, correction, review response) using situation-behavior-impact-request structure. Use when the user asks to "give feedback to...", "write a feedback message", "respond to this review", or needs a kind but clear correction/appreciation note.
metadata:
  namespace: communication
  topic: feedback-message-writer
---

# Feedback Message Writer

Specific, kind, and actionable — critique work and behavior, never the person. Output **only** the message.

## Format (correction)

```markdown
Hi <name>,

<Situation: when/where, factual.> I noticed <behavior, observable>.

<Impact: effect on the work/team/user, concrete.>

<Request: specific change going forward + offer of help/support.>

Thanks for <acknowledgment of effort/strength>.
```

## Format (appreciation)

```markdown
Hi <name>,

<Specific action> made <concrete difference>. <Evidence: outcome, metric, quote.>

<Why it matters beyond this instance.>

Thank you — <closing>.
```

## Rules

- **SBI structure:** Situation (when/where) → Behavior (observable, no mind-reading) → Impact (concrete effect) → Request (specific, doable). Vague feedback ("be more careful") is forbidden.
- **One topic per message.** Bundling three corrections into one note guarantees none land. Split or sequence explicitly.
- **No sandwich padding:** appreciation must be genuine and specific, never a sugar-coating wrapper around criticism. Lead with the point.
- **Assume good intent:** describe impact without attributing motives ("the deploy broke X" not "you didn't care").
- **Facts only from the user:** names, dates, outcomes — `<TODO>` placeholders. Never invent incidents or praise.
- Match channel tone (written feedback for records, verbal for sensitive items — flag when a topic should not be written cold).
- Keep it short: correction ≤ ~8 lines, appreciation ≤ ~5. No preamble.
