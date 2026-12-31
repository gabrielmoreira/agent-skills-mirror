---
recorded: 2026-12-30T05:28:50Z
incident_date: 2026-12-29
---
# Treat removal of an absent provider sandbox as successful cleanup

**Rule:** Make provider removal idempotent on a typed not-found response. Propagate other failures.

**Trigger surface:** Removing a sandbox after provisioning fails or cleanup repeats.

**Incident:** On 2026-12-29, staging logged a cleanup error after Platinum returned HTTP 404. The resource was already absent, but remove rejected and the caller logged a false failure.

**Enforcement:** `apps/api/src/platform/providers/platinum-status.test.ts` exercises absent, successful, and failed removal through the real HTTP adapter.
