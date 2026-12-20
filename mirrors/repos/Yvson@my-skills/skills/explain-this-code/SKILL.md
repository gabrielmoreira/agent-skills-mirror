---
name: explain-this-code
description: Explain a code snippet, function, file, or module in plain language — purpose, flow, key parts, side effects, and gotchas. Use when the user asks "explain this code", "what does this do", "walk me through this file", or pastes code they need understood.
metadata:
  namespace: code
  topic: explain-this-code
---

# Explain This Code

Explain the code as written, in reading order. Output **only** the explanation Markdown.

## Format

```markdown
## `<name>` — <file/path if known>

**Purpose:** <one sentence: what it does and why it exists>

**Flow**
1. <step in execution order>
2. <step>

**Key parts**
| Part | Role |
|---|---|
| `<identifier>` | <what it does here> |

**Side effects / inputs / outputs:** <I/O, mutations, external calls — or "pure">

**⚠️ Gotchas:** <edge cases, surprising behavior, hidden assumptions — or omit>
```

## Rules

- **Read the actual code first.** Every claim traces to a line; never explain from the name/signature alone. If code is missing, say what is needed instead of guessing.
- **Purpose before mechanics:** one sentence on *why*, then the flow. Readers need the map before the streets.
- **Flow follows execution order**, including branches and early returns. Name the conditions that change the path.
- **Key parts table** for identifiers a reader must track (state, parameters, return values). Skip trivial locals.
- **Side effects explicit:** I/O, network, DB writes, global mutation, throws. "Pure" only when verified.
- **Gotchas are mandatory when present:** off-by-one risks, swallowed errors, ordering assumptions, performance cliffs. Omit the section only when genuinely none.
- No invented behavior, APIs, or file paths — `<TODO>` placeholders. Keep it to ~1 page; link related files instead of expanding.
