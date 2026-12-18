---
recorded: 2026-12-17T16:31:31Z
incident_date: 2026-12-17
---
# Resolve a session's agent before any path builds it a new box

**Rule:** A decision about which agent a session runs must be taken before the env build of every new box (`agentForNewBox` in `config-releases/repoint.ts`), not only in a route the booted daemon calls. A build that fails before the box starts must record its real cause on the sandbox row.

**Trigger surface:** Adding a path that provisions a box for an existing session (reopen, restart, recovery), or a check that runs only once the daemon is up (`GET …/config-release`).

**Incident:** 2026-12-17, an enterprise self-host workspace. A merged change request removed the agent a stopped session ran. The re-point to the default agent (decision 2026-09-24) ran only on the daemon's descriptor request. The reopen built a new box for the removed agent, the env build threw `Agent "<name>" is not declared.`, and the box never started. The sandbox row was closed with no cause, so the UI showed "The sandbox provider could not start this session. Try again." and every Retry failed the same way.

**Enforcement:** `apps/api/src/config-releases/repoint-new-box.test.ts` (the decision) and `sandbox-provisioning-error.test.ts` (a dropped agent never reads as a provider fault). None yet for a new provision path that skips `agentForNewBox`.
