---
name: release-checklist
description: Create a release checklist (pre-release checks, version bump, changelog, build/publish, verification, rollback) for shipping a version. Use when the user asks for a "release checklist", "prepare the release", "ship vX.Y.Z", or needs a go/no-go list before publishing.
metadata:
  namespace: release
  topic: release-checklist
---

# Release Checklist

A go/no-go list where every item is verifiable. Output **only** the Markdown checklist.

## Format

```markdown
## Release checklist: <version> — <YYYY-MM-DD>

### Pre-release
- [ ] All PRs merged; CI green on the release branch (`<command>` — <result>)
- [ ] Version bumped: `<file>` → `<version>`
- [ ] CHANGELOG updated (Keep a Changelog format)
- [ ] Migrations reviewed; backward-compatible or rollback noted

### Build & publish
- [ ] Build: `<command>` — <artifact>
- [ ] Tests on the artifact: `<command>` — <result>
- [ ] Tag: `git tag v<version>` + push
- [ ] Publish: <registry/release action> — <link>

### Verify
- [ ] Smoke check: `<command/URL>` — <expected result>
- [ ] Monitoring: <dashboard/alert to watch>

### Rollback (if needed)
- [ ] <exact revert steps: previous tag/artifact>
```

## Rules

- **Every box is checkable:** a command, a link, or an observable state. "Make sure everything works" is not an item.
- **CI/test results are real:** only mark items whose commands were actually run, with results. Unrun items stay unchecked — never pre-check.
- **Version bump names the file(s)** (`package.json`, `pyproject.toml`, `*.csproj`…) from the actual repo — never guessed.
- **Migrations/rollback explicit:** schema changes state compatibility and the revert path before publishing, not after.
- **Tag format matches repo history** (`v1.2.3` vs `1.2.3`) — check existing tags instead of inventing one.
- No invented versions, dates, or registry steps — `<TODO>` placeholders. Keep it to ~1 page.
