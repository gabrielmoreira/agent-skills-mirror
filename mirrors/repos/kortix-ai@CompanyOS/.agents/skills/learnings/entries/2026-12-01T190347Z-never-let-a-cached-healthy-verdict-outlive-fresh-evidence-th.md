---
recorded: 2026-12-01T19:03:47Z
incident_date: 2026-11-28
---
# Never let a cached healthy verdict outlive fresh evidence that the daemon is silent

**Rule:** A cache that lets a repair skip a box ("checked current at T") is dropped the moment any caller sees the daemon silent: an unanswered turn probe, a session open past its unreachable budget, an edge refusal. Only the repair's own reads (two ingress reads, then the box loopback) decide what to do next.

**Trigger surface:** Adding a TTL or a "recently checked" gate to any health, repair or relaunch path; adding a new caller of `scheduleLegacyRuntimeBootstrap`.

**Incident:** 2026-11-28, prod, one session box. It was checked current at 15:35:39Z, and an agent command starved it 13 s later. For 4 h, 800 reaper passes logged `skipped-recent-check` (`LEGACY_CHECK_TTL_MS` = 6 h) and never probed the dead daemon. Session open and the edge refusal already dropped the cached verdict; the reaper did not. Fixed in PR #13422.

**Enforcement:** `apps/api/src/projects/sandbox-reaper.test.ts` ("a running box whose turn probe gets no answer drops its cached current verdict for the repair", and the answered case keeps it).
