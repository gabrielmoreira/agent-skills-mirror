---
recorded: 2026-12-18T19:58:33Z
incident_date: 2026-12-18
---
# Retain project invalidation before any ref row exists

**Rule:** Persist a project-wide invalidation fence before a ref row exists. Serialize fence reads and row creation against invalidation; never hold that lock during Git work.

**Trigger surface:** Shared base-tip claims, first proof publication, and explicit base moves.

**Incident:** PR #14763 originally fenced only existing rows. A pre-move proof could populate a previously absent ref after a fresh claim, restoring the old tip. Real PostgreSQL barriers and a local authenticated descriptor reproduced the gap.

**Enforcement:** `apps/api/src/config-releases/base-tip.integration.test.ts` covers absent claims, absent first publishers, fresh publishers and repeated invalidation. `apps/api/src/__tests__/integration-config-release-base-move.test.ts` checks a cold non-default ref's exact source commit and file blob.
