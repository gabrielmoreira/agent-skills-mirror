---
name: adr-writer
description: Write an Architecture Decision Record (ADR) in Markdown — context, decision, alternatives considered, consequences. Use when the user asks to "write an ADR", "record this decision", "document why we chose X", or a significant technical choice needs a durable record.
metadata:
  namespace: adr
  topic: adr-writer
---

# ADR Writer

Write one ADR as a standalone Markdown file (suggested path: `docs/adr/NNNN-<slug>.md`, next number from existing ADRs). Output **only** the ADR Markdown (plus the suggested path on one line when asked to save).

## Template

```markdown
# ADR-NNNN: <Decision title>

- **Status:** Proposed | Accepted | Deprecated | Superseded by ADR-MMMM
- **Date:** <YYYY-MM-DD>
- **Deciders:** <names/roles>

## Context

<The problem and the forces at play: constraints, requirements, deadlines.
What happens if we do nothing?>

## Decision

<The chosen option, stated as a decision: "We will …". One paragraph,
plus the key mechanics a future reader needs.>

## Alternatives considered

### <Alternative A>
<How it works, pros, cons, why rejected.>

### <Alternative B>
<How it works, pros, cons, why rejected.>

## Consequences

- **Positive:** <benefits that follow>
- **Negative:** <costs, risks, and lock-in accepted>
- **Neutral:** <follow-ups, migrations, things to revisit>
```

## Rules

- **Context before decision.** A reader in 12 months must understand *why* without asking anyone. Include the forces (cost, team skill, deadlines), not just the problem.
- **Alternatives are mandatory** — at least one serious alternative with honest pros/cons and the rejection reason. "Do nothing" counts when it was genuinely considered.
- **Decision is singular and present-tense** ("We will use PostgreSQL…"). No hedging with multiple options.
- **Consequences are honest:** negative consequences are the point of the record. Include lock-in, operational cost, and revisit triggers ("revisit if X").
- Status starts at `Proposed` unless the user says it was already accepted. Never rewrite history: superseding decisions get a new ADR that references the old one.
- Keep it to ~1 page. Link related ADRs, issues, and benchmarks instead of pasting them.
