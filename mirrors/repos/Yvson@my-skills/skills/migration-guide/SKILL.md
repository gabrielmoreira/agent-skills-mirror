---
name: migration-guide
description: Write a migration/upgrade guide (what changed, step-by-step upgrade, breaking changes, rollback) for a version bump, API change, or framework upgrade. Use when the user asks for a "migration guide", "upgrade guide", "how to migrate from X to Y", or consumers need to move versions safely.
metadata:
  namespace: migration
  topic: migration-guide
---

# Migration Guide

Write a guide that moves a consumer from the old version to the new one without data loss or downtime surprises. Output **only** the Markdown guide.

## Template

```markdown
# Migration guide: <old> → <new>

## What changed

<Summary table or bullets: change → impact → required action.>

## Before you upgrade

- <backup, prerequisite version, downtime window if any>

## Upgrade steps

1. <Step with exact command/config change>
2. <Step …>

## Breaking changes

### <Change>
- **Before:** `<old code/config>`
- **After:** `<new code/config>`
- **Why:** <one line>

## Verification

- <Observable check the upgrade worked>

## Rollback

1. <How to revert, step by step>

## Timeline

<Deprecation dates / support windows when known, else `<TODO>`.>
```

## Rules

- **Every breaking change gets Before/After** with real code/config snippets from the actual diff or release notes — never invented APIs.
- **Steps are ordered and executable:** exact commands, file paths, and config keys. State prerequisites (minimum old version, backups) before step 1.
- **Rollback is mandatory** and tested-order: how to undo each step, in reverse. If rollback is impossible past a point (data migration), say where the point of no return is.
- **Verification is observable:** a command, endpoint, or UI check with expected output — not "confirm it works".
- **Downtime/data-loss warnings** appear before the steps that cause them, not after.
- No invented versions, dates, or deprecations — `<TODO>` placeholders. Keep it to what a consumer needs; link the changelog/release notes for full detail.
