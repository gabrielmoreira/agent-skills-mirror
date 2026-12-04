---
recorded: 2026-12-03T15:05:55Z
incident_date: 2026-12-03
---
# A tunnel watchdog waits 150 s before it probes a new quick tunnel and needs two failed probes 60 s apart

**Rule:** A tunnel watchdog never probes a quick tunnel younger than 150 s. After that, a tunnel is dead only when cloudflared exited, or when two probes at least 60 s apart both fail. A rotation logs the old tunnel's age and the reason.

**Trigger surface:** Editing the tunnel watchdog in `scripts/worktree/cli.ts`, `scripts/worktree/lib/services.ts` or `scripts/dev-local.sh`, or the advice text in `sandboxCallbackDeadTunnelReason`.

**Incident:** 2026-12-03. On one network a new `*.trycloudflare.com` hostname resolved after about 40 s (1.1.1.1), 61 s (home router) and 81 s (macOS system resolver). The old watchdog probed at 60 s, confirmed 5 s later and rotated the tunnel. It rotated 5 times in 5 minutes, then trycloudflare answered every new quick tunnel from the machine with `429 Tunnelstore request failed` for about 30 min. That blocked a live proof.

**Enforcement:** `scripts/worktree/__tests__/tunnel-watchdog.test.ts` pins the decision (young tunnel never dead, one failure not dead, two failures under 60 s apart not dead, two failures 60 s apart dead, exited process dead). `scripts/dev-local.sh` repeats the constants by hand: no test reads it.
