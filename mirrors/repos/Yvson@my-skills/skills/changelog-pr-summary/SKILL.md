---
name: changelog-pr-summary
description: Summarize the last changes (current branch diff or recent commits) in Keep a Changelog 1.1.0 format for a PR comment or CHANGELOG.md entry. Use when the user asks for a "changelog summary", "PR comment with changes", "Keep a Changelog format", or "summarize changes for the PR".
metadata:
  namespace: changelog
  topic: pr-summary
---

# Changelog PR Summary (Keep a Changelog 1.1.0)

Summarize the changes under review — the current branch diff vs its base, or the commits the user names — as a [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) entry ready to paste into a PR comment or `CHANGELOG.md`.

## Gather the changes first

- Prefer `git diff <base>...HEAD` (or the staged diff) and `git log --oneline <base>..HEAD`.
- Read the diff; classify every hunk. Never summarize from commit subjects alone.
- If the working tree is dirty and the user said "last changes", include uncommitted changes and say so in one line above the entry.

## Output format

```markdown
## [Unreleased]

### Added
- <user-visible capability, one line>

### Changed
- <behavior change to existing capability>

### Fixed
- <bug fix with symptom>

### Removed
- <removed capability>

### Deprecated
- <capability still present but scheduled for removal>

### Security
- <security-relevant fix>
```

## Rules (Keep a Changelog 1.1.0)

- **Categories only when non-empty.** Omit empty sections entirely. Order: Added, Changed, Deprecated, Removed, Fixed, Security.
- **User-facing language.** Describe what changed *for users/consumers*, not implementation steps. "Add cursor pagination to `GET /posts`" beats "Refactor handler".
- **One line per change**, imperative mood, no trailing period needed. Link issues/PRs inline: `(#123)`.
- **Breaking changes** go under Changed with a `**Breaking:**` prefix and a migration note in the same bullet or the line below.
- **No internal noise:** exclude formatting-only, test-only, CI-only, and comment-only changes unless they affect consumers. If *everything* is internal, say so in one line instead of emitting empty sections.
- Version heading: use `[Unreleased]` for PR comments; use the target version (`[1.2.0] - 2026-12-18`) only when the user names a release.
- Output **only** the Markdown entry (plus at most one line noting the diff range used). No preamble.
