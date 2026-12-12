---
recorded: 2026-12-12T01:50:15Z
incident_date: 2026-12-12
---
# Evaluate owner-only controls against the authorized acting principal

**Rule:** Resolve the actor once, authorize that actor, and evaluate owner-only controls against `actingPrincipal(actor)`. Require a user principal for a human ownership check. An inherited My Kortix credential still acts as its person; a governed service principal never borrows its launcher's ownership. Read-side capability flags use the same check as the write.

**Trigger surface:** An HTTP route combines an IAM action check with a user-role ownership requirement or returns a corresponding `can_change` flag.

**Incident:** On 2026-12-12, review of PR #14268 identified an identity mismatch in session-oversight authorization. Isolated synthetic HTTP tests reproduced six refused-write and six capability-flag mismatches before the missing check was added. No deployed reproduction was performed; deployment impact was not measured.

**Enforcement:** `integration-authorization-http-matrix-iam-oversight-write.test.ts` asserts governed caller refusal and unchanged stored state, with person and inherited My Kortix owner positive controls. `integration-authorization-http-matrix-iam-footprints.test.ts` asserts the matching `can_change` result.
