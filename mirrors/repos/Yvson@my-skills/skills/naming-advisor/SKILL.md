---
name: naming-advisor
description: Propose names for variables, functions, classes, files, endpoints, or concepts in the project's ubiquitous language and conventions. Use when the user asks "what should I name this", "naming suggestions", "rename X to...", or needs consistent terminology.
metadata:
  namespace: naming
  topic: naming-advisor
---

# Naming Advisor

Names that reveal intent and match the codebase. Output **only** the Markdown suggestions.

## Format

```markdown
## Names for <thing>

| Name | Kind | Why it fits |
|---|---|---|
| `<name>` | <variable/function/class/file/endpoint> | <intent it reveals + convention matched> |

**Recommended:** `<name>` — <one-line rationale>

**Avoid:** `<name>` — <why it misleads>
```

## Rules

- **Intent over implementation:** `retryCount` beats `n`; `calculateTotal` beats `doMath`. Names answer "what/why", not "how".
- **Match repo conventions first:** read neighboring code for casing (`camelCase`/`snake_case`/`PascalCase`), suffixes (`*Handler`, `*Service`), and vocabulary. Flag conflicts instead of imposing foreign style.
- **Ubiquitous language:** use the domain terms from code/docs (see `glossary-writer`). Synonyms for the same concept are a defect — pick one term.
- **Boolean/collection honesty:** booleans read as predicates (`isActive`, `hasPermission`); collections plural (`userIds`); counts suffixed (`retryCount`).
- **Length proportional to scope:** short names for tight scopes, descriptive for public APIs. No abbreviations except universally understood ones (`id`, `url`).
- **Give 2–4 options max** with a single recommendation and the rejected trap. No invented domain terms — `<TODO: confirm term>` when the vocabulary is unknown.
