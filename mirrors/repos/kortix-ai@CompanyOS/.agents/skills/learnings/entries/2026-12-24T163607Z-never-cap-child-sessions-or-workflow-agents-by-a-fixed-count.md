---
recorded: 2026-12-24T16:36:07Z
incident_date: 2026-12-24
supersedes: 2026-11-07T225054Z-a-child-session-that-names-no-agent-runs-with-its-caller-s-o.md
---
# Never cap child sessions or workflow agents by a fixed count: queue launches on real capacity, keep the depth cap, and stop children when their parent stops

**Rule:** Do not refuse a subagent, workflow agent or teammate launch because of a fixed count. There is no `KORTIX_PI_CLOUD_SUBAGENTS_MAX`, `KORTIX_WORKFLOW_MAX_AGENTS`, `KORTIX_WORKFLOW_MAX_CONCURRENT` or 40-children-per-10-minutes API cap. A launch that the API answers 408/429/502/503/504 waits (`Retry-After`, else exponential backoff) and starts by itself; the workflow card counts working and waiting agents. The only subagent refusal is the depth cap (`KORTIX_PI_CLOUD_SUBAGENTS_MAX_DEPTH`, 2). A person-approved `max_agents` stays an explicit cap. Stopping a parent call or run stops every child, including a create that was still queued or in flight. The agent-name rule in the superseded entry is unchanged.

**Trigger surface:** kortixd `harness/pi/cloud-subagent.ts` spawn/resume queueing, `extensions/workflow.ts` agent slots/caps, `runtime.ts` `workflowLimits`, apps/api `projects/lib/session-create.ts` child create; any path that launches many sessions.

**Incident:** 2026-11-07: a My Kortix session whose colleagues refused started 149 child sessions in 22 minutes; the 40-per-10-minute cap added then protected against a retry loop but capped legitimate wide fan-out (Marko, 2026-12-24: "all this should be unlimited? WHY THE LIMITS"). 2026-12-24 (PR #15038): removed the 4-live-children, 4-concurrent-workflow-agents, 50-agent defaults and 40-child cap; protection is now depth 2, workspace budgets/credits, explicit workflow approval, and real-capacity backpressure.

**Enforcement:** `pi-cloud-subagent.test.ts` (>4 separate/background children, capacity queue retry, stop parent stops all children), `pi-workflow.test.ts` (>4 concurrent agents, capacity queue and waiting count, stop while queued stops children), `workflow-tool.test.tsx`/mobile `agents-workflow.test.ts` (working and waiting counts). `child-session-limit.integration.test.ts` is retired with the cap. The agent-name enforcers from the superseded entry still apply.
