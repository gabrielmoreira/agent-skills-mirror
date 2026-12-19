---
name: feature-request-writer
description: Write a feature request (problem, proposed solution, alternatives, acceptance criteria) from an idea or user need. Use when the user asks to "write a feature request", "propose a feature", "draft a feature issue", or wants a structured enhancement proposal.
metadata:
  namespace: features
  topic: feature-request-writer
---

# Feature Request Writer

Write a feature request that states the user problem before proposing a solution. Output **only** the Markdown (plus a one-line suggested title).

## Title

`feat(<area>): <capability in user terms>` — e.g. `feat(posts): cursor pagination for infinite scroll`.

## Template

```markdown
## Problem

<Who has what pain, how often, and what it costs today. Evidence over adjectives.>

## Proposed solution

<The capability from the user's side: what they will be able to do.
Sketch the UX/API surface, not the implementation.>

## Alternatives considered

- <Alternative> — <why it falls short>

## Acceptance criteria

- [ ] <observable outcome>
- [ ] <observable outcome>

## Out of scope

- <related thing this request deliberately does not do>

## Open questions

- <decision needed before implementation> — or omit section
```

## Rules

- **Problem first, with evidence.** "Users struggle with X" needs a source (support tickets, analytics, incident) or `<TODO: evidence>`.
- **Solution describes behavior, not code.** No class names, table schemas, or library choices — those belong in design/implementation.
- **Alternatives are honest:** at least one real alternative (including "do nothing") with the rejection reason.
- **Out of scope is mandatory** — it prevents scope creep during implementation more than any other section.
- Acceptance criteria are checkboxes a tester can verify without reading code.
- No invented metrics, user counts, or deadlines — `<TODO>` placeholders instead.
- If the repo has a feature-request template, mirror its headings instead.
