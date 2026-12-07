---
recorded: 2026-12-07T00:40:52Z
incident_date: 2026-12-07
---
# Fence in-place recovery against a live Stop in the SQL claim

**Rule:** Include `noLiveStopClaim(now)` in the atomic recovery claim. A pre-read cannot exclude a Stop acquired afterward.

**Trigger surface:** A caller claims a removed runtime for in-place recovery while Stop can still own the active row.

**Incident:** PR #13952 review reproduced recovery during an intentional Stop. The shared claim checked only another recovery lease.

**Enforcement:** `integration-reaper-removed-recovery.test.ts` acquires Stop after reading the row. The real PostgreSQL claim refuses the stale reader and leaves metadata untouched. An expired Stop remains recoverable.
