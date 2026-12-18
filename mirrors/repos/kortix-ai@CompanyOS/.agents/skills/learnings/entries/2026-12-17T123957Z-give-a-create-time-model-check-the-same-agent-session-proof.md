---
recorded: 2026-12-17T12:39:57Z
incident_date: 2026-12-16
---
# Give a create-time model check the same agent-session proof the runtime path uses

**Rule:** When a gateway key rule depends on who calls (a member, or a service account acting in its own live session), give every check that decides "may this model run" the same proof the request path has. `isOwnAgentSession` (`apps/api/src/secrets/account-resource.ts`) recognizes a service account only through a live session token. The session-create probe (`apps/api/src/projects/lib/session-create.ts`) runs before the child session exists, so it passes the caller's session as `callerSessionId`; only the shared-key lookups in `resolve-candidates.ts` read it.

**Trigger surface:** `isModelServableForAccount` / `resolveEffectiveModel` (`llm-gateway/resolution/default-model.ts`), the shared-key lookups in `llm-gateway/resolution/resolve-candidates.ts`, the key rules in `secrets/account-resource.ts`, and any change of which identity a session token names (#14543).

**Incident:** 2026-12-16 05:27Z to the fix's release. v0.18.15 (#14543) made a scheduled session's token name the agent's service account. v0.18.16 (#14599) restored workspace-shared ChatGPT keys for that account on the gateway path, which carries a `sessionId`. The session-create probe carried none, so `POST /v1/projects/:id/sessions` from a factory session answered `400 Model "kortix/codex/gpt-6.1-sol" is not available for this account`. The software factory's merge gate starts its independent reviewer that way: every merge pass ended `merged=0 review_started=0 errors=review-gate` for ~31 h, and 36 PRs waited. Claude workers kept starting, because `claude-agent/*` skips the key lookup, so nothing looked down.

**Enforcement:** `apps/api/src/__tests__/integration-unattended-gateway-codex.test.ts` (DB suite): a service account's child-session probe with its live calling session reaches the workspace-shared Codex login; with no calling session, a session it holds no token for, or a stopped sandbox it does not.
