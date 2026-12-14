---
recorded: 2026-12-13T02:57:54Z
incident_date: 2026-12-13
---
# Check callback eligibility before deleting a sandbox placeholder

**Rule:** Run the synchronous sandbox callback eligibility check before deleting a placeholder for reallocation. Keep the materialized-runtime refusal first.

**Trigger surface:** An admin migrates an unmaterialized legacy sandbox to an allowed provider.

**Incident:** KRTX-5659: the local API returned 200 after deleting a synthetic placeholder, although the allocator returned without allocating because its callback was loopback. No deployed surface was exercised.

**Enforcement:** `pnpm test -- --id ADM-11` uses real local GoTrue AAL2. It asserts repeated 503 refusals preserve the sandbox, session and provider events, materialized runtimes remain 409, and AAL1 remains 403.
