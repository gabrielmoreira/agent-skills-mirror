---
recorded: 2026-12-21T19:27:48Z
incident_date: 2026-12-21
---
# Keep workspace mutation scope and admitted prompt delivery distinct

**Rule:** Require both the write action and the target session binding for external workspace mutations. Keep already-admitted prompt attachment delivery target-bound and internal; never infer its authority from an HTTP header or from the absence of an actor.

**Trigger surface:** Shared sandbox forwarding, preview cookies, and queued prompt or steer attachment materialization.

**Incident:** PR #14877 added the write action but omitted the external credential's session binding. The same guard also refused the API's admitted attachment writer because it intentionally carries no request actor.

**Enforcement:** `apps/api/src/__tests__/integration-session-workspace-volume.test.ts` exercises sibling reads, sibling mutation refusal, own writes, preview cookies, internal upload/import, and refusal of mismatched or sandbox-authored delivery markers against real PostgreSQL and the real forwarding path.
