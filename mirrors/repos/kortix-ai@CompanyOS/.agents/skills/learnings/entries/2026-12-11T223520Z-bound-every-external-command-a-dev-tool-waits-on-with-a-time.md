---
recorded: 2026-12-11T22:35:20Z
incident_date: 2026-12-11
---
# Bound every external command a dev tool waits on with a timeout

**Rule:** A dev tool that waits on an external command passes a timeout (`sh(cmd, { timeoutMs })` in `scripts/worktree/lib/exec.ts`) when that command can block on something an agent cannot answer: a permission prompt, a lock, a network call. On a timeout it reports and leaves state unchanged. It never treats "could not read" as "empty" before a write.

**Trigger surface:** Adding a `spawnSync`/`sh()` call to `scripts/worktree` or any other command agents run unattended (`pnpm worktree create|start`, hooks, test runners), especially `crontab`, `security`, `osascript`, `launchctl` or anything macOS may gate behind TCC.

**Incident:** 2026-12-11. `pnpm worktree start` refreshed the autoclean cron line with `crontab <file>`. On a macOS laptop that call waited on a permission prompt and never returned; `sh()` had no timeout, so the agent session's stack start hung for 35 min until the `crontab` child was killed by hand. `crontab -l` failing was also read as an empty crontab, so a write after a failed read would have dropped the user's own cron lines.

**Enforcement:** none yet: `readCrontab`/`writeCrontab` in `scripts/worktree/cli.ts` pass a 15 s timeout and return `undefined`/a reason; checked by hand with a fake `crontab` on `PATH` that sleeps (read hang: exit 1 after 16 s; write hang: exit 1 after 15 s; dev code: still hung at 60 s). The enforcer to build: a lint over `scripts/` that flags `sh([...])` of `crontab`, `security`, `osascript` or `launchctl` without `timeoutMs`.
