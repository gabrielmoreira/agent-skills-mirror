---
name: changelog-entry
description: Write a single CHANGELOG entry (Keep a Changelog categories) for one change, PR, or fix. Use when the user asks to "add a changelog entry", "write a changelog line", "document this change in CHANGELOG.md", or needs one entry without a full release summary.
metadata:
  namespace: changelog
  topic: changelog-entry
---

# Changelog Entry

Write one entry for one change, in [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) style. Output **only** the Markdown entry (ready to paste under the right version heading).

## Format

```markdown
### Added
- <user-visible capability> (#<pr>)
```

Categories: `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security` — pick exactly one per entry (two only when a change genuinely spans categories, e.g. deprecate + add replacement).

## Rules

- **User-facing language:** what consumers gain/lose/fix, not implementation steps. "Add cursor pagination to `GET /posts`" beats "Refactor PostHandler".
- **One line, imperative mood**, no trailing period required. Link the PR/issue inline: `(#123)`.
- **Breaking changes** get `**Breaking:**` prefix plus the migration in the same bullet or the line below.
- **Pick the right category:** new capability → Added; behavior change → Changed; bug fix → Fixed; removal → Removed; scheduled removal → Deprecated; vulnerability fix → Security. When unsure, ask which user-visible effect matters most.
- **No internal noise:** formatting, test-only, and CI-only changes get no entry — say so in one line instead of emitting an empty section.
- Version heading: `[Unreleased]` unless the user names a release version/date.
- Ground the entry in the actual diff/commit — never invent capabilities or PR numbers (`<TODO>` when unknown).
