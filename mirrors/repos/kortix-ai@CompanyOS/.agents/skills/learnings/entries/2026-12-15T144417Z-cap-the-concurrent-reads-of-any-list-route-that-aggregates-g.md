---
recorded: 2026-12-15T14:44:17Z
incident_date: 2026-12-15
---
# Cap the concurrent reads of any list route that aggregates gateway_request_logs per row, and fail readiness only on a pool that refuses connections or completes nothing

**Rule:** A list route that runs an aggregate over `gateway_request_logs` for each returned row runs that read behind a per-process permit (`createReadPermits` in `apps/api/src/shared/cost-read-guard.ts`): a few at once, a bounded queue, then the retryable 429 `cost_read_busy`. Check the plan of a correlated read with parameters, not literals: the planner multiplies the selectivities of `project_id` and `session_id` and estimates 1 row unless the table has a `dependencies` statistic on them. Fail `/health/ready` only when the pool refuses a connection or completes no statement for a long time; a busy pool still serves.

**Trigger surface:** Adding or changing a per-row spend or usage subquery in a list route; a client that pages a list in parallel or polls it; changing `apps/api/src/replica/pool-probe.ts` or the readiness handler.

**Incident:** 2026-12-15 13:15–13:25 UTC, prod. An internal Kortix App paged 19 trigger loops' runs in parallel and polled every 5 s. Each page's spend read took 2–13 s on an `idx_gateway_logs_session` plan estimated at 1 row. The reads held all 18 pool connections of the 3 API tasks, and about 900 requests answered 5xx. The readiness `SELECT 1` waited in the busy pool, ECS replaced 2 tasks, and the new tasks failed the same check. `ANALYZE` alone did not change the plan. Fix: PR #14614 (statistic migration, permits, busy-pool readiness); the App now reads 2 loops at a time and polls every 30 s.

**Enforcement:** `apps/api/src/shared/cost-read-guard.test.ts` (permit limits and the 429), `apps/api/src/replica/pool-probe.test.ts` (a busy pool stays ready, a refused or stuck one fails), `integration-trigger-runs-covering-index.test.ts` (the spend read stays index-only). None yet for the plan on prod-sized data: a DB suite that seeds a skewed project/session distribution and asserts the covering index.
