---
name: user-story-writer
description: Write user stories (As a… I want… so that…) with acceptance criteria from a need or feature idea. Use when the user asks for a "user story", "story for...", "As a user I want", or needs backlog-ready stories from requirements.
metadata:
  namespace: product
  topic: user-story-writer
---

# User Story Writer

One persona, one capability, one benefit — independently valuable. Output **only** the Markdown stories.

## Format

```markdown
### Story: <short title>

**As a** <persona>, **I want** <capability>, **so that** <benefit>.

**Acceptance criteria**
- [ ] <observable outcome>
- [ ] <observable outcome>

**Out of scope:** <explicit exclusion> (omit when none)
```

## Rules

- **Persona is a role, not a name:** "As a shopper", "As an admin" — never "As a John". One persona per story; split when personas differ.
- **Benefit is the *so that*:** the user's outcome, not the system's ("so that I can check out faster", not "so that the API is RESTful").
- **Independent and valuable:** each story stands alone and delivers user value without its siblings. Split compound stories ("and also…") ruthlessly.
- **Acceptance criteria are testable** (see `acceptance-criteria-writer`): observable outcomes a tester can verify. No implementation details (tables, classes, libraries).
- **Out of scope stated** when adjacent features tempt creep.
- No invented personas, metrics, or deadlines — `<TODO>` placeholders. Keep each story ≤ ~10 lines.
