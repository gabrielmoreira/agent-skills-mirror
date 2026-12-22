---
recorded: 2026-12-16T14:59:56Z
incident_date: 2026-12-16
---
# Do not treat an unavailable provider confirmation as a stopped sandbox

**Rule:** Only settle a provider Stop on a confirmed terminal state, an explicit removed response, or the provider's typed not-running verdict. Retry failed reads within the existing confirmation window.

**Trigger surface:** Changing Stop confirmation in `apps/api/src/platform/providers/platinum.ts` or handling unavailable provider state in the Stop callers.

**Incident:** On a local synthetic session, a transient read failure after the Stop ACK was treated as absence before the provider reported a terminal state. The API persisted `stopped` prematurely.

**Enforcement:** `apps/api/src/platform/providers/platinum-stop-confirm.test.ts` checks that transient and malformed reads cannot settle Stop, persistent errors fail closed, and explicit terminal verdicts still settle immediately.
