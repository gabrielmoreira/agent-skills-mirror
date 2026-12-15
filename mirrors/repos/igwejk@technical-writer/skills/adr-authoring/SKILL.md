---
name: adr-authoring
description: Create an architecture decision record (ADR) that records one architectural decision already made, the context and forces at the time, the options considered and the consequences, so current and future engineers understand what was decided and why. Use for new ADRs, for ADRs that supersede or deprecate earlier ones, and for corrections to drafts that are not yet accepted. Not for proposing a change that still needs review or agreement; use `rfc-authoring`. Not for detailing how the decided approach will be built; use `technical-design-document-authoring`.
---

# ADR authoring

Write for two readers: the engineer working today who needs to know what was decided and what it constrains, and the engineer years from now who wants to change it and must understand why it was reasonable at the time. The first needs the decision and its consequences stated plainly; the second needs the context that has since disappeared.

## Establish the brief

Read the request and supplied material before writing: the RFC, proof-of-concept report, discussion record and any earlier ADRs on the same subject. Identify the decision, who made it and when, the options that were genuinely considered and the forces that drove the choice. Check whether an existing ADR covers the same question; if so, the new record supersedes it. Do not edit an accepted ADR's decision or context; only a draft or proposed ADR may be revised. If the decision has not actually been made, say so; the document needed may be an RFC. Ask only questions whose answers would change the recorded decision or its rationale.

The user can supply as little as the decision and the reason. This brief is available for reuse, not a questionnaire to impose:

```text
Create: [new ADR, ADR superseding ADR-NNN, or correction to a draft]
Decision:
Decided by and date:
Context and forces at the time:
Options considered:
Sources: [RFC, proof of concept, discussion]
```

## Record the decision so it can be revisited

1. **Record one decision.** State it in one or two active sentences: "We will use PostgreSQL as the primary store for the order service." If the material contains several independent decisions, write one ADR for each and link them. A record that bundles decisions cannot be superseded in part.
2. **Capture the context and forces as they were at decision time.** Describe the problem, constraints, requirements, deadlines, team skills, costs and evidence that shaped the choice, in the past or present tense of that moment. Name forces that pulled in opposite directions. Do not import later knowledge; a future reader judges the decision by what was known then.
3. **Show the options actually considered.** List each real option with the reason it was chosen or rejected against the forces. Do not invent options to make the decision look thorough; if only one option was considered, say so.
4. **State consequences both ways.** Record what becomes easier, what becomes harder, the risks accepted, follow-up work required and the conditions under which the decision should be revisited. An ADR listing only benefits will mislead the person who later inherits the costs.
5. **Govern the record by status and supersession.** Give each ADR a number, title, date, status (proposed, accepted, deprecated or superseded) and deciders. When a decision changes, write a new ADR that supersedes the old one and update only the old record's status and link. The decision carries mandatory weight for the work it governs, so never imply approval: use `[DECIDER REQUIRED]` or `[DATE REQUIRED]` when the source does not supply them, and never invent evidence, figures or dates.

Use this short structure unless the team has its own:

```text
# ADR-NNN: [Decision as a short noun phrase]
Status: [Proposed | Accepted | Deprecated | Superseded by ADR-NNN]
Date: | Deciders: | Supersedes: [ADR-NNN, if any]
## Context
## Decision
## Options considered
## Consequences
```

## Write and revise

- Write briefly and factually; most ADRs fit on one page. Use *we will* for the decision, concrete nouns for components and versions where they matter, and links to the RFC, proof of concept or evidence rather than repeating them. Brief is not cryptic: keep the context and constraints a future reader needs to understand why the decision was made. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Adopt event sourcing" leaves open for which data, what replaces what and what it costs; "store order state changes as an append-only event log in the order service; other services read projections and may no longer query the order tables directly" makes it clear. Label any illustrative scenario as such.
- For a new ADR, write the whole record. For a superseding ADR, state what changed in the context or evidence and link both ways. For a correction to a draft or proposed ADR, change only the requested passages and any directly affected consequences.

## Review and deliver

Read the draft as today's engineer: *What exactly was decided, and what does it stop me doing?* Then as the future engineer: *Why was this reasonable then, what did it cost, and what would justify changing it?* Resolve gaps in the text and remove anything not about this one decision.

Unless the user specifies another format, return only the complete ADR as Markdown source in one fenced `markdown` block. If the ADR contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
