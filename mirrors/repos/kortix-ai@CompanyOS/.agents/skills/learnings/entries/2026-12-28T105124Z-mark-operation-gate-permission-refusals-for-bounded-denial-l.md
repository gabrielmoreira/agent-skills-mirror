---
recorded: 2026-12-28T10:51:24Z
incident_date: 2026-12-28
---
# Mark operation-gate permission refusals for bounded denial logging

**Rule:** Mark the operation gate's `agent_permissions` HTTPException with `markAgentGrantDenial`, just like the IAM denial constructor. Keep the 403 response and authorization decision unchanged.

**Trigger surface:** Changing permission refusal constructors or global refusal logging.

**Incident:** A caller retried file search without its required permission. The operation gate correctly refused every request, but its separate JSON exception constructor bypassed the existing bounded agent-grant logging and emitted a warning per request.

**Enforcement:** `apps/api/src/__tests__/unit-agent-operation-denial-log.test.ts` exercises the real gate and checks the denial mark, unchanged typed response and unreachable handler. `apps/api/src/shared/dead-credential-log.test.ts` checks bounded logging and burst escalation for that mark.
