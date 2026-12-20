---
name: comment-writer
description: Write or fix code comments that explain why (constraints, workarounds, non-obvious logic) and delete comments that restate code. Use when the user asks to "add comments", "comment this code", "explain with comments", or needs why-comments for tricky sections.
metadata:
  namespace: code
  topic: comment-writer
---

# Comment Writer

Comments explain *why*; code explains *what*. Output **only** the commented code (or the comment lines with placement notes).

## Rules

- **Why, never what:** `// Retry because the API is eventually consistent (see #123)` beats `// Retry 3 times`. If a comment restates the next line, delete it instead of writing it.
- **Link the reason:** issue/PR numbers, spec sections, or external constraints (protocol quirks, vendor bugs) — a why without a source rots silently.
- **Workarounds are labeled:** `// WORKAROUND: <library bug> — remove when <condition>` with the removal trigger. Unlabeled workarounds become permanent mysteries.
- **TODOs are actionable:** `// TODO(#123): <specific task>` — owner/issue required. Bare `// TODO fix later` is noise; flag it.
- **Match file style:** same comment syntax, density, and tone as surrounding code. Read neighboring comments first.
- **No commented-out code:** dead code belongs in git history, not comments. Flag it for deletion instead of commenting around it.
- **Keep comments adjacent and short** (1–3 lines). Long explanations belong in docs/ADRs — link them.
- Never invent issue numbers, constraints, or vendor behaviors — `<TODO>` placeholders.
