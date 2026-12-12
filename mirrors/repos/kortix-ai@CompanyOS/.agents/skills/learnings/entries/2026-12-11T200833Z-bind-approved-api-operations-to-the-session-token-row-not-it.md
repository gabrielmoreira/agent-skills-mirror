---
recorded: 2026-12-11T20:08:33Z
incident_date: 2026-12-11
---
# Bind approved API operations to the session token row, not its credential variant

**Rule:** Resolve the person for a critical replay from the exact dispatched approval and its current session token binding. A token can be session-bound without naming a service account.

**Trigger surface:** Exposing a Kortix API operation that runs after human approval.

**Incident:** PR #13379 accepted only service-account-shaped session credentials. PR #13854 exposed the operation through the approval gate, but replay still refused the person-backed session token minted by My Kortix since PR #11240.

**Enforcement:** `apps/api/src/__tests__/integration-service-account-secret.test.ts` exercises the HTTP gate, approval and replay for both credential shapes, a child, a trigger, cron and a person PAT.
