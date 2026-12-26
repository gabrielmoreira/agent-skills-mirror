---
recorded: 2026-12-24T13:59:29Z
incident_date: 2026-12-23
---
# Bound how long a box may hold a folder its session lost, and never call a pending attach a revocation

**Rule:** A pass that fails names one of two cases: the box still holds a folder its session lost (`REVOCATION`, refused at the API until it lands), or a folder the session may use is not mounted yet (nobody holds too much). Only the first is urgent, and it has an end: tries at most 60 s apart, then the box stops after 5 minutes (`folder_access_lost`). A storage code this API does not know keeps its own name; it is never mapped to the sentence of another one.

**Trigger surface:** Changing `recordFailedPass`, `boundRevocation` or the conflict codes in `apps/api/src/drives/`, or adding a storage code.

**Incident:** 2026-12-23, prod. A session's log said `REVOCATION` with the sentence of a name clash, right after storage held back optional mounts: it was an attach still pending. In another case the unmount had to wait for a busy mount, and nothing limited the wait. The API refused the session's turns meanwhile.

**Enforcement:** `src/__tests__/integration-drive-revocation-lands.test.ts` and `src/drives/volumes-conflict-codes.test.ts`.
