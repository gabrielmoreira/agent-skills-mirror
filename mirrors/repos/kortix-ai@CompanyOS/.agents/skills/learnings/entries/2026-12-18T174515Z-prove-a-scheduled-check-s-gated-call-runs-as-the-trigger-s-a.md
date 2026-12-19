---
recorded: 2026-12-18T17:45:15Z
incident_date: 2026-12-18
---
# Prove a scheduled check's gated call runs as the trigger's agent, and keep gated calls out of dry runs

**Rule:** A scheduled check that calls a gated or permissioned action (`kortix apps exec`, an admin write, a restricted App) must be proven once in the trigger's own agent identity, from its session log or audit, before it counts as a guard. Its dry-run mode must skip every call a rule can hold for approval. A failed read must name its reason (held, not visible, exit code), never a bare "unreadable".

**Trigger surface:** Adding a watchdog or monitor check to a company script that a cron trigger runs as an agent, or adding a `--dry-run` path that people and agents run in their own sessions.

**Incident:** 2026-12-18, the company workspace. An agent in a person's session ran `factory-watchdog --dry-run` 3 times. Each run made a `kortix.apps.exec` call that the person's default rules held for approval. The person approved each card, and the approved result reached the session as a message the agent could not place: it said the result "belongs to another session". The resume text named only the action (fixed in #14752: it now names the request time and the redacted arguments). The check found a second fault: the scheduled watchdog runs as the `engineering` agent, whose `apps` grant does not include the restricted App, so the backend memory guard added on 2026-11-30 never read a number in 18 days. Every pass folded it into `monitoring-unknown` as "memory unreadable".

**Enforcement:** company `scripts/lib/backend-memory.test.ts` (a held exec and an App the caller cannot see each name their reason; company PR #590). `apps/api/src/__tests__/integration-held-call-run.test.ts` asserts the request line in the resume message. None yet for proving a scheduled check in its trigger identity: the enforcer to build is a watchdog line that alerts when one of its own checks has returned no number for 24 h.
