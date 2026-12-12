---
recorded: 2026-12-12T01:01:53Z
incident_date: 2026-12-12
---
# Limit event bodies before authorization reads the stream

**Rule:** Run the event request body limit before authentication evaluates body-dependent boundaries or policies. Hono's limiter must read an unlocked stream.

**Trigger surface:** Registering event emission middleware or changing authorization body reads.

**Incident:** KRTX-5601 reproduced an authorized session emit returning 500 without Content-Length. Auth consumed the stream before the route's limiter. Real chunked loopback HTTP reproduced it too.

**Enforcement:** `apps/api/src/__tests__/integration-authorization-http-matrix-events-body.test.ts` checks registry dispatch, loopback transport, persisted attribution, conditional policies, approvals, agent boundaries, and exact size limits.
