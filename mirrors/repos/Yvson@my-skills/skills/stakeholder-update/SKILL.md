---
name: stakeholder-update
description: Translate technical work into a stakeholder update (impact, progress, risks, decisions needed) without jargon. Use when the user asks for a "stakeholder update", "update for leadership", "non-technical summary", or needs progress communicated to business audiences.
metadata:
  namespace: communication
  topic: stakeholder-update
---

# Stakeholder Update

Business impact first, technology second, jargon never. Output **only** the Markdown update.

## Format

```markdown
## Update: <project/feature> — <YYYY-MM-DD>

**Bottom line:** <one sentence: status + what it means for the business>

**Progress**
- <milestone reached> — <user/business effect>

**Impact & risks**
- <risk or delay> — <effect + mitigation>

**Decisions needed**
- <decision> from <person/team> by <date> — or "None"

**Next milestones**
- <milestone> — <date or `<TODO>`>
```

## Rules

- **Bottom line first:** status and business meaning in one sentence. Stakeholders read the first line and skim the rest.
- **Translate, don't dumb down:** replace implementation terms with outcomes ("checkout errors down 40%" not "fixed NPE in handler"). Keep numbers that exist; `<TODO>` for missing ones — never invent metrics.
- **Risks come with mitigations** and business effect (delay, cost, quality), not technical detail.
- **Decisions needed are explicit:** what, from whom, by when. "None" when empty — never invent asks.
- **Dates are commitments only when real:** mark estimates as estimates; `<TODO>` for unknowns.
- Keep it to ~10 lines. No preamble, no apology padding, no internal codenames without a gloss.
