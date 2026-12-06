# 0003. Own repository, keeping the layout

Last verified: 2026-11-29

## Status

Accepted.

## Context

Skillforge was first built inside `AngelosP/my-copilot-config`. Its benchmark records refer to commits and relative paths in that repository.

## Decision

Skillforge moved into this repository with fresh history. The directory layout was kept as it was, so the historical benchmark records and their relative paths still work:

| Folder | Holds |
| --- | --- |
| `tools/copilot-skill-creator/` | The CLI |
| `skills/copilot-skill-creator/` | The Copilot chat skill |
| `tests/benchmarks/` | The studies |

## Consequences

- Historical registrations pin commits that exist only in `AngelosP/my-copilot-config`. Use that repository when a historical tool needs those exact commits. Never rewrite the recorded pins.
- Users who installed the skill from the old repository must point `SKILLFORGE_ROOT` at this checkout and reinstall ([DEPLOY.md](../DEPLOY.md#upgrading-from-my-copilot-config)).
- The package keeps its own folder and scripts, so npm commands run from `tools/copilot-skill-creator/`, not from the repository root.
