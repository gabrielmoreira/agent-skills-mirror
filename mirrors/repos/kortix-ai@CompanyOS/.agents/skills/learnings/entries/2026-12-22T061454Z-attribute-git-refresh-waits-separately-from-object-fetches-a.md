---
recorded: 2026-12-22T06:14:54Z
incident_date: 2026-12-22
---
# Attribute Git refresh waits separately from object fetches and diff work

**Rule:** Keep fixed request-scoped timings for mirror refresh ownership, joining a refresh, missing-object transfers and diff commands. These intervals overlap; never add them as independent portions of total time. A diagnostic does not establish a performance fix.

**Trigger surface:** Git-backed change-request diffs and shared mirror/object-store reads.

**Incident:** A slow diff investigation could attribute work only to the aggregate Git stage. That evidence could not distinguish a shared refresh wait, object hydration or patch execution. Rollout overlap alone did not identify a cause.

**Enforcement:** `apps/api/src/projects/git/diff-timing.test.ts` checks cold/warm object transfers and an active shared wait in a failure snapshot. `integration-change-request-diff-timing-http.test.ts` checks fixed non-identifying timing entries through authenticated HTTP bursts, live tips and deleted-branch snapshots.
