---
name: acceptance-criteria-writer
description: Write testable acceptance criteria (Given/When/Then or checklist) for a story, feature, or bugfix. Use when the user asks for "acceptance criteria", "AC for...", "definition of done", or needs verifiable conditions before implementation.
metadata:
  namespace: product
  topic: acceptance-criteria-writer
---

# Acceptance Criteria Writer

Criteria a tester can verify without asking what was meant. Output **only** the Markdown criteria.

## Format (Given/When/Then — preferred for behavior)

```markdown
### AC-<n>: <criterion title>

- **Given** <precondition/state>
- **When** <action/event>
- **Then** <observable outcome>
```

## Format (checklist — for simple/CRUD criteria)

```markdown
- [ ] <observable outcome>
- [ ] <observable outcome>
```

## Rules

- **Observable outcomes only:** status codes, rendered text, persisted state, emitted events. "Works correctly" and "user-friendly" are not criteria.
- **Cover the edges proportionately:** happy path + invalid input + permission/visibility variants + empty/not-found states. Happy-path-only AC guarantees surprises.
- **One behavior per criterion.** Compound criteria ("and also…") split into separate ACs with separate IDs.
- **Preconditions are concrete:** role, data state, feature flag — a tester sets up from the criterion alone.
- **No implementation leakage:** no table names, class names, or library choices. Behavior only.
- **Numbered and stable** (`AC-1`, `AC-2`…) so tests/PRs can reference them. No invented endpoints, messages, or limits — `<TODO>` placeholders.
- Keep the set tight (3–7 per story typical). More means the story needs splitting (see `user-story-writer`).
