---
recorded: 2026-12-26T19:18:05Z
incident_date: 2026-12-26
---
# Bound optional config version hashing before the request deadline

**Rule:** Bound optional content hashing by wall time as well as bytes. Preserve listed paths, sizes and modes with null hashes after the hash budget; propagate request cancellation and genuine storage failures. Restore the caller's abort reason when the storage transport wraps it.

**Trigger surface:** Config version detail and paginated file reads.

**Incident:** Config file pages exceeded the API's 25-second deadline while reading file contents to calculate hashes. A byte ceiling and eight concurrent reads did not bound the number of network round trips or their latency.

**Enforcement:** `apps/api/src/projects/config-versions/file-hashes.test.ts` exercises a stalled reader with a fake clock, request cancellation and storage failure. `integration-config-versions-cost.test.ts` exercises the real HTTP page through the storage transport with held content reads.
