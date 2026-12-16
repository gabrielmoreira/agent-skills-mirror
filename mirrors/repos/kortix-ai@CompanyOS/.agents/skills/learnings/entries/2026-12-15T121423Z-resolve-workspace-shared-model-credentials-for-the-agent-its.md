---
recorded: 2026-12-15T12:14:23Z
incident_date: 2026-12-15
---
# Resolve workspace-shared model credentials for the agent itself during unattended turns

**Rule:** Separate the session actor from the personal provider account owner. A live, workspace-bound agent uses only the workspace-shared account pool.

**Trigger surface:** Changes to session token identity or named gateway credential resolution.

**Incident:** v0.18.15 changed unattended tokens to name their agent. The gateway still required a workspace member to use shared ChatGPT accounts, so unattended Codex turns failed.

**Enforcement:** `integration-unattended-gateway-codex.test.ts` exercises authenticated gateway resolution through HTTP with real database rows.
