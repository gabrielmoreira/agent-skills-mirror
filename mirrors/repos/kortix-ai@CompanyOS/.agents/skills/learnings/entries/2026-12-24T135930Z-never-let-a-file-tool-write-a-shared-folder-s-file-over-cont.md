---
recorded: 2026-12-24T13:59:30Z
incident_date: 2026-12-23
---
# Never let a file tool write a shared folder's file over content its session has not read

**Rule:** In a folder many sessions mount, `write` and `edit` land only on content this session has read, and look again after the write. Storage keeps the last write, so a tool that skips the look deletes another agent's work with no trace. A shell write cannot be guarded; `GET /v1/drives/{driveId}/files/history` and `kortix drive history` find the earlier version for about 7 days.

**Trigger surface:** Adding a tool or a command that writes `/Project` or `/Memory` through the mount, or changing `apps/kortix-sandbox-agent-server/src/harness/pi/shared-files.ts`.

**Incident:** 2026-12-23, found in a review of concurrent edits. Two agents wrote the same file of a shared folder. The first write was gone, with no copy, version or warning.

**Enforcement:** `pi-shared-files.test.ts` (3 of its 7 tests fail without the guard) and `src/__tests__/integration-drive-file-history.test.ts`. What stays unprotected is in `work/config-volume/concurrent-edits.md`.
