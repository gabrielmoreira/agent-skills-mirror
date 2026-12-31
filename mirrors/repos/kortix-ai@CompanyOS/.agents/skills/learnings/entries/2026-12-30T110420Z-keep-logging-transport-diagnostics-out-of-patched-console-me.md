---
recorded: 2026-12-30T11:04:20Z
incident_date: 2026-12-30
---
# Keep logging transport diagnostics out of patched console methods

**Rule:** Disable the logging SDK's own console exceptions when console methods feed that SDK. Report dropped logs only through the original console, with a bounded warning rate.

**Trigger surface:** API logger transport configuration and global console interception.

**Incident:** On 2026-12-30, transient collector connection refusals produced one console error per failed log. The console patch enqueued those errors into the same failed transport, amplifying the burst.

**Enforcement:** `apps/api/src/__tests__/unit-logger-transport-failure.test.ts` exercises the real SDK against a refused loopback connection and checks termination, one local warning, and preservation of application errors.
