---
name: dependency-update-notes
description: Write dependency upgrade notes (what changed, breaking changes, steps, verification, rollback) from a diff or release notes. Use when the user asks for "dependency update notes", "upgrade notes for X", "document this bump", or a library/framework upgrade needs a safe rollout record.
metadata:
  namespace: dependencies
  topic: dependency-update-notes
---

# Dependency Update Notes

Document one upgrade so a reviewer can approve it and an operator can roll it back. Ground everything in the actual diff/release notes. Output **only** the Markdown notes.

## Format

```markdown
# Dependency update: <package> <old> → <new> — <YYYY-MM-DD>

## Why
<1–2 sentences: security fix, feature need, EOL, or compatibility. Link the advisory/release.>

## Changes
| Package | Old | New | Breaking? |
|---|---|---|---|
| <name> | <version> | <version> | <yes/no> |

## Breaking changes & required actions
- <change> — <action needed, with before/after snippet>

## Steps
1. <install/config step>
2. <code/config adjustment>

## Verification
- <test/build command> — <result>
- <runtime check>

## Rollback
1. <revert steps: versions, lockfile, config>
```

## Rules

- **Why first:** security advisories (with CVE/GHSA id when known), EOL dates, or feature needs — never "bump to latest" without a reason.
- **Breaking changes come from the release notes/diff**, each with the required action and a before/after snippet. Never invent breaking changes or dismiss them without checking.
- **Verification lists only commands actually run**, with real results. Unrun checks stay listed as pending — never fabricate green builds.
- **Rollback is concrete:** exact previous versions + lockfile/config revert steps. If data/config migration makes rollback lossy, say where the point of no return is.
- **Scope the blast radius:** transitive updates, peer-dependency conflicts, and license changes noted when present.
- No invented versions, CVEs, or dates — `<TODO>` placeholders. Keep it to ~1 page; link upstream release notes instead of copying them.
