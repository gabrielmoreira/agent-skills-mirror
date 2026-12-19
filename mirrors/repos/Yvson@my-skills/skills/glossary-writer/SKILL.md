---
name: glossary-writer
description: Write or extend a project glossary (term, definition, aliases) in ubiquitous language from code/docs/conversation. Use when the user asks for a "glossary", "define these terms", "domain vocabulary", or new terms need consistent definitions.
metadata:
  namespace: docs
  topic: glossary-writer
---

# Glossary Writer

Define terms the way the project actually uses them — one canonical definition per term, aliases mapped to it. Output **only** the Markdown glossary (or the new entries when extending).

## Format

```markdown
## Glossary

| Term | Definition |
|---|---|
| **<Term>** | <One-sentence definition in project terms. Aliases: <synonyms>.> |
```

For terms needing more than one sentence, use definition-list style instead:

```markdown
### <Term>

<Definition paragraph.>
_Aliases: <synonyms>._
```

## Rules

- **Ubiquitous language:** definitions use the project's own vocabulary (same words as code, APIs, and docs). If code says `Post`, the glossary defines `Post` — not "article".
- **One canonical term per concept:** pick the term used in code/contracts; list the others as aliases pointing to it. Flag conflicts ("code uses X, docs say Y") instead of silently picking one.
- **Definitions are one sentence** (table) unless the concept genuinely needs context. Define by what it *is* in this system, not dictionary meaning.
- **Ground in evidence:** derive terms from code identifiers, API contracts, docs, or the user's text. Mark invented/uncertain definitions `<TODO: confirm>`.
- **Alphabetical order** in tables; keep formatting consistent with the existing glossary when extending one.
- Include units, ranges, or examples only when they disambiguate ("**Token** — …; expires after 30 min").
- No preamble. When extending, output only the new/changed entries plus a note of any conflicts found.
