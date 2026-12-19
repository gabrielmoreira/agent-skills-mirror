---
name: rfc-writer
description: Write an RFC (request for comments) proposing a significant change — motivation, proposal, alternatives, rollout, open questions. Use when the user asks to "write an RFC", "draft an RFC for...", "propose a design", or a cross-team change needs review before implementation.
metadata:
  namespace: rfc
  topic: rfc-writer
---

# RFC Writer

Write an RFC that gets a decision, not just comments. Output **only** the Markdown document (suggested path: `docs/rfcs/NNNN-<slug>.md` when saving).

## Template

```markdown
# RFC-NNNN: <Proposal title>

- **Status:** Draft | In review | Accepted | Rejected | Superseded
- **Author:** <name/team> · **Date:** <YYYY-MM-DD> · **Reviewers:** <names/teams>

## Summary

<3–5 sentences: what is proposed, why now, and what decision is needed from reviewers.>

## Motivation

<The problem with evidence: pain, cost, incidents, blocked work. What happens if we do nothing?>

## Proposal

<The design: components, interfaces, data flow, migration path. Diagrams (mermaid) welcome.>

## Alternatives considered

### <Alternative A>
<Sketch, pros, cons, why not chosen.>

### <Alternative B>
<Sketch, pros, cons, why not chosen.>

## Rollout & migration

<Phases, backward compatibility, rollback plan, timeline.>

## Open questions

- <question needing reviewer input> — <options>
```

## Rules

- **Decision-first summary:** a reviewer who reads only the Summary must know what is being asked. State the decision needed and by when.
- **Motivation with evidence:** numbers, incidents, blocked teams. "It would be cleaner" is not motivation.
- **Proposal is implementable:** interfaces, data flow, and migration path concrete enough that an engineer could start after acceptance. Hand-waving belongs in Open questions.
- **Alternatives are real:** at least one serious alternative (including "do nothing") with honest trade-offs and the rejection reason.
- **Rollout includes rollback:** how it ships incrementally and how it is undone. Breaking changes name the migration for consumers.
- **Open questions are genuine:** each with options, not rhetorical. Mark `<TODO>` for unknown facts instead of inventing them.
- Keep it reviewable (~2–4 pages). Link ADRs, benchmarks, and prototypes instead of pasting them.
