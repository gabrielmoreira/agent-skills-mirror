---
name: changelog-initializer
description: Bootstrap a CHANGELOG.md (Keep a Changelog 1.1.0 header, Unreleased section, version format) for a repo that has none, optionally backfilled from git history. Use when the user asks to "add a changelog", "initialize CHANGELOG.md", "start tracking changes", or a repo lacks release history.
metadata:
  namespace: changelog
  topic: changelog-initializer
---

# Changelog Initializer

Create the file once, correctly, so future entries (see `changelog-entry`) slot in. Output **only** the Markdown file content (plus a 2–3 line note).

## Template

```markdown
# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- <first notable change>

## [0.1.0] - <YYYY-MM-DD>

### Added
- Initial release.
```

## Rules

- **Keep a Changelog 1.1.0 header verbatim** (format + SemVer lines with links). Categories in order: Added, Changed, Deprecated, Removed, Fixed, Security.
- **Backfill only from evidence:** derive past versions from `git tag` + `git log` between tags; never invent versions, dates, or changes. No tags → single `[Unreleased]` + initial entry only.
- **Version format:** `[X.Y.Z] - YYYY-MM-DD` with compare links (`[Unreleased]: https://…/compare/vX.Y.Z...HEAD`) when the remote URL is known — `<TODO>` otherwise.
- **Initial entry is honest:** "Initial release" only when true; otherwise summarize the current state from the repo (README/manifests).
- **One file, ready to commit:** no placeholders presented as final (except `<TODO>` for unknown remote/dates, flagged in the note).
- Keep it minimal — future entries grow it. Link `changelog-entry`/`release-notes` skills for ongoing use.
