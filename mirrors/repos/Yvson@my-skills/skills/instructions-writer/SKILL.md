---
name: instructions-writer
description: Write agent instruction files (AGENTS.md, .github/instructions/*.instructions.md, CLAUDE.md) with frontmatter, applyTo globs, and durable repo rules. Use when the user asks to "write instructions", "create AGENTS.md", "agent instructions for this repo", or needs persistent guidance for AI tools.
metadata:
  namespace: instructions
  topic: instructions-writer
---

# Instructions Writer

Durable, scoped rules an agent loads automatically. Output **only** the instruction file Markdown (plus the suggested path).

## Format

```markdown
---
description: <When these instructions should load>
applyTo: '<glob pattern>' # optional — auto-load when matching files are attached
---

# <Scope title>

<1–2 sentences: what this governs and why.>

## Rules

- <imperative, falsifiable rule>
- <rule with concrete example>

## Examples

<Right vs wrong snippet when the rule is visual/code-shaped.>
```

## Rules

- **Description is the trigger:** state when to load (file types, tasks). Vague descriptions load at wrong times or never.
- **`applyTo` globs are precise:** `**/*.cs`, `src/api/**` — not `**/*`. Over-broad globs pollute every session.
- **Rules are imperative and falsifiable:** "Handlers must not call repositories directly" (checkable) beats "write clean code" (not). One rule per bullet.
- **Examples for code-shaped rules:** right vs wrong snippet. Prose-only rules for process rules.
- **Durable over ephemeral:** repo conventions, architecture constraints, pitfalls — not today's task list. Task-specific guidance belongs in the prompt, not instructions.
- **No duplication:** link sibling instruction files/skills instead of restating them. Keep each file focused on one scope.
- Suggested paths: repo-wide `AGENTS.md` (root), scoped `.github/instructions/<name>.instructions.md`. Validate frontmatter parses before saving.
