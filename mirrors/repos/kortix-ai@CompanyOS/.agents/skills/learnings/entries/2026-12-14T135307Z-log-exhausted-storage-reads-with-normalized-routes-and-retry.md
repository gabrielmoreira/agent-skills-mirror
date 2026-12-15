---
recorded: 2026-12-14T13:53:07Z
incident_date: 2026-12-14
---
# Log exhausted storage reads with normalized routes and retry timing

**Rule:** When storage exhausts its retries with 502, 503 or 504, record the upstream status, code, normalized route, total elapsed milliseconds and attempt count. Drop volume IDs, query paths and provider bodies. Throttle by route shape and status, not volume.

**Trigger surface:** `apps/api/src/drives/volumes.ts`, the adapter used by artifact details, Files and background Drive workers.

**Incident:** KRTX-5398: an artifact detail failure could be traced to a storage metadata refusal, but its log carried no elapsed time or attempt count. An empty provider body left no additional cause to inspect. This change records the missing evidence; it does not change storage retries or request deadlines.

**Enforcement:** `apps/api/src/drives/volumes-unavailable-diagnostics.test.ts` exercises the real adapter over loopback HTTP, including an empty refusal, retry exhaustion, recovery, different volumes, a missing file and one-attempt writes.
