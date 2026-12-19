---
name: release-notes
description: Generate release notes for a version from git history between tags (grouped Added/Changed/Fixed, breaking changes, upgrade notes). Use when the user asks for "release notes", "notes for vX.Y.Z", "what changed since the last release", or a GitHub Release draft.
metadata:
  namespace: release
  topic: release-notes
---

# Release Notes

Generate release notes from `git log <prev-tag>..HEAD` (or the range the user names). Read commit subjects *and* the diff where subjects are vague. Output **only** the Markdown, ready for a GitHub Release or `CHANGELOG.md`.

## Format

```markdown
## v<major.minor.patch> — <YYYY-MM-DD>

<1–2 sentence headline: the theme of this release.>

### Added
- <capability> (#<pr>)

### Changed
- <behavior change> (#<pr>)

### Fixed
- <bug fix> (#<pr>)

### Removed
- <removed capability> (#<pr>)

### ⚠️ Breaking changes & upgrade notes
- <what breaks> — <migration step>
```

## Rules

- **Group by user impact**, not by commit type alone. Merge duplicate/related commits into one bullet; link the PR/issue numbers.
- **Breaking changes first-class:** any removed/renamed API, config, or behavior gets a bullet under Breaking changes with the concrete migration step. Never bury them under Changed.
- **Omit empty sections.** Internal-only releases (CI, refactors with no behavior change) get one honest line instead of padded sections.
- **No invented versions/dates.** Use the tag/date the user provides; otherwise `<version>`/today's date placeholders.
- Keep bullets one line each, imperative, user-facing language (see `changelog-pr-summary` for the Keep a Changelog categories this mirrors).
- End with the full commit range link when known: `**Full changelog:** <compare-url>`.
