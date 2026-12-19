---
recorded: 2026-12-18T19:42:29Z
incident_date: 2026-12-18
---
# Answer a turn probe from the running process only: a prompt restored after a restart is never in flight

**Rule:** `turn_in_flight: true` on `/kortix/health?turn=1` means the daemon process that answers is running or queuing that turn. A prompt that is only on record (restored from the dump or the session log) with no verdict and an idle runtime is a turn the previous process died in: answer it terminal. apps/api renews the box and the turn on every `true`, so a wrong `true` has no bound below the 24 h `turnAbsoluteMaxMs` ceiling.

**Trigger surface:** Changing `turnProbe` in `apps/kortix-sandbox-agent-server/src/harness/pi/runtime.ts`, the dump or session-log restore, or any oracle apps/api reads to decide that a turn is alive (`observeSandboxTurn`, the reaper, `settleCompletedInboxTurns`).

**Incident:** 2026-12-18, a prod session. The agent started a CPU-heavy background render, the box stopped answering, and the wake ladder rebooted it. The new daemon restored the transcript from the session log. `turnProbe` fell through to "on record, not yet answered, still ours" and reported the dead turn in flight. The reaper renewed it on every pass. Stop forwarded an abort to an idle runtime (a no-op with no end frame), a restart did not settle it, and a new prompt waited behind it with `reason: turn_active`. `POST …/sessions/:id/stop` closed it (`end_reason: runtime_gone`).

**Enforcement:** `apps/kortix-sandbox-agent-server/src/__tests__/pi-harness.test.ts`, "a turn the box died in reads as over once the log is restored" and "a prompt the box died on before any reply reads as stranded".
