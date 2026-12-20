---
name: semver-advisor
description: Decide the next semantic version (major/minor/patch) for a change set and list the bump steps. Use when the user asks "is this a major bump", "what version should this be", "semver for this change", or needs a version decision before release.
metadata:
  namespace: release
  topic: semver-advisor
---

# Semver Advisor

Classify by consumer impact, not by effort. Output **only** the Markdown recommendation.

## Format

```markdown
## Recommendation: `<current>` → `<next>` (<major|minor|patch>)

**Why:** <1–2 sentences tied to the changes>

| Change | Impact | Bump driver |
|---|---|---|
| <change> | breaking / additive / fix | <major / minor / patch> |

**Bump steps**
1. <file(s) to edit: package.json / pyproject / csproj>
2. <changelog entry>
3. <tag: `v<next>`>
```

## Rules (SemVer 2.0.0)

- **Breaking change → major** (removed/renamed API, changed behavior/defaults, incompatible config/data). **Additive, backward-compatible → minor.** **Bug fix only → patch.** Pre-1.0 (`0.x`): minor may break — state the repo's convention when known.
- **Classify every change in the set** in the table; the highest driver wins. Mixed sets don't average out.
- **Current version from evidence:** git tags / manifest version — never guessed. Unknown → `<TODO: confirm current version>`.
- **Bump steps name real files** from the repo (manifests, changelog, tag format matching history `vX.Y.Z` vs `X.Y.Z`).
- **Deprecations are minor** (still works, scheduled removal); removals are major. Flag deprecations explicitly.
- No invented versions, dates, or breaking-change claims — ground in the actual diff/release notes.
