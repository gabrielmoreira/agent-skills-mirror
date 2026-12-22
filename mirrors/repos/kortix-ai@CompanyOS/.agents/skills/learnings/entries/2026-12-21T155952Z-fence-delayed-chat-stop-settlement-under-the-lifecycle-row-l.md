---
recorded: 2026-12-21T15:59:52Z
incident_date: 2026-12-21
---
# Fence delayed chat stop settlement under the lifecycle row locks

**Rule:** Lock the session row, then the sandbox row, before checking a stop generation and settling its chat run. Reject a resumed sandbox, a wake in flight, or a different stoppedAt.

**Trigger surface:** A detached confirmed-stop callback updates an agent chat run.

**Incident:** PR #14871: a real PostgreSQL row-lock regression reproduced a delayed Stop marking a newer turn done in the same synthetic session.

**Enforcement:** `integration-agent-chat-working.test.ts` commits a same-session resume while settlement waits and checks that both canonical and chat working states remain running. It also checks a later stop generation and an in-flight wake.
