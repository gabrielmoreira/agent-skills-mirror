---
recorded: 2026-12-22T21:46:54Z
incident_date: 2026-12-22
---
# Bound the git processes of background work a page read starts, and never compute a value the caller does not read

**Rule:** Background work that a page read queues (the Review risk rating, any "compute it off the request path") counts its git processes per item, and that count never grows with the agents, files or branches of the workspace. A shared classifier called for a side purpose skips what that caller never reads: the rating calls `classifyCommits(..., { agentsChanged: false })`, because only the merge and the revert decide the agent boundary. A periodic re-check of a stored value resolves its inputs first (here the base and head tips) and keeps the value when they did not move. Git child processes run on the web task's CPU: thousands a minute starve its event loop, and every request on that task waits.

**Trigger surface:** Adding a caller of `classifyMerge` or `classifyCommits`; adding work to `agentsChangedWithClosure` or `agentReleaseClosure`; changing `change-request-risk-compute.ts` (`STALE_AFTER_MS`, `RISK_BACKFILL_LIMIT`, `MAX_CONCURRENT`) or what `collectInboxItems` schedules; any background job a polled route starts per row; a CPU spike on one web task with normal database load (read `config git reads` per project and task in the log).

**Incident:** 2026-12-22, prod, on an internal workspace with many agents and over a hundred open change requests, after its switch to view mode. Each open Review page read re-queued every rating on its page that was 10 minutes old, about 50, on each API task that served the read. Since 2026-12-09 (#13953) each rating built every agent's release at two commits, about a thousand git processes, for a value the rating discarded. One task at a time ran 4,000 to 16,000 git processes a minute for 5 to 8 minutes, reached 100% CPU, and answered dozens of requests 503 after the 25 s deadline. The bursts moved between tasks every 10 minutes while a Review page was open. The ratings themselves never changed: no base or head had moved. Fix: branch `cr-risk-cost`.

**Enforcement:** `apps/api/src/__tests__/integration-change-request-risk-git-cost-http.test.ts`: with 12 agents in kortix.yaml, a first rating starts at most 50 git processes (114 before the fix), a check of an unmoved rating at most 12 (88 before), a rating after a head move at most 50 (110 before), counted from `KORTIX_GIT_TRACE`.
