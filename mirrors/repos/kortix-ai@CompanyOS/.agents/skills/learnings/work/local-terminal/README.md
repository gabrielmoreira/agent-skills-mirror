---
title: The Kortix terminal as a main coding environment
status: in review (#13837, branch `local-terminal`): P0 terminal + P1/P2 Kortix Computer (paths, clipboard, links, notifications, ports both ways, claude in the person's terminal); P3/P4 planned
owner: Marko
updated: 2026-12-05
---

# The Kortix terminal as a main coding environment

## Problem

A person cannot work a full day in a Kortix session terminal (`kortixt`,
`kortix sessions shell`, the web Terminal panel). Measured on `dev`,
2026-12-05:

| # | Defect | Where |
|---|---|---|
| 1 | Tab and Shift+Tab never reach the shell in the TUI panel | `apps/tui/src/features/terminal/keys.ts` |
| 2 | Typing in a terminal does not keep the sandbox awake | no PTY path extends the session deadline |
| 3 | A reconnect replays 64 KiB instead of resuming: history shows twice, output is lost, replayed queries are answered into the shell | `apps/kortix-sandbox-agent-server/src/routes/kortix/pty.ts` |
| 4 | `kortix sessions shell` never reconnects, leaves terminal modes set, and returns `0` for every end | `apps/cli/src/commands/sessions-shell.ts` |
| 5 | A daemon restart starts a new shell under the old id without a signal | `pty.ts` `attachOrCreate` |
| 6 | F1–F12 send nothing and legacy Alt chords lose Alt in the TUI panel | OpenTUI embedded terminal |
| 7 | A UTF-8 character split across two PTY reads becomes U+FFFD | `pty.ts` decodes each read to a string |
| 8 | No liveness detection: no pong timeout, 25 s retry budget, no sleep handling | `apps/tui/src/features/terminal/pty-session.ts` |
| 9 | One shell per session in the TUI; an exited shell stays first in the list | `pty.ts`, `sessions-shell.ts` |
| 10 | Port forwarding carries HTTP and WebSocket only; ports are found by a regex over terminal text | `apps/cli/src/port-forward.ts`, `apps/tui/src/features/ports` |
| 11 | Nothing in the sandbox reaches the person's computer: no browser open, no clipboard image, no notification | none |
| 12 | The computer tunnel is request/response JSON only: no streams, stdin, tty or TCP | `packages/agent-tunnel` |

## Target

A session terminal behaves like a local terminal tab, and a session works with
the person's computer:

1. **Terminal.** Bytes pass unchanged in both directions. A reconnect resumes
   at the exact byte. The local terminal is only ever in the modes the remote
   program set, and it is restored on every exit path.
2. **Link.** The computer agent (`@kortix/agent-tunnel`) holds a byte-stream
   connection to the session. Sandbox ports appear on the computer's
   `localhost`, raw TCP included, and the reverse.
3. **`kortix local`.** From the sandbox shell: open a URL in the person's
   browser, read and write the clipboard (text and images), show a
   notification, run a streaming command on the computer, copy files.

## Decisions

See [`decisions.md`](decisions.md).

## Phases

| Phase | Ships | State |
|---|---|---|
| P0 | Terminal core: byte ring with offsets and exact resume in kortixd (protocol v2), the attach client in `@kortix/sdk`, `kortix sessions shell` on it, TUI key fixes and a full-screen terminal, terminal input keeps the sandbox awake | in review, #13837 |
| P1 | Kortix Computer link (D7): `/computer` mount and the computer's paths at their own place, on-demand link through the API and the computer agent, clipboard / open / notify in the person's terminal, the connect and status UX | in review, #13837 |
| P2 | Ports in both directions over the link, raw TCP, discovery from real listeners; `claude` signed in in the person's terminal | in review, #13837 |
| P3 | `kortix local exec` (streaming, stdin, signals, tty), `kortix local cp`, the computer's files in the sandbox | planned |
| P4 | Terminal tabs, a shell that survives a daemon restart, restore after a sandbox restart, latency measurement | planned |

## Files

- Protocol v2: [`terminal-protocol.md`](terminal-protocol.md),
  `packages/api-contract/src/terminal.ts`.
- Daemon: `apps/kortix-sandbox-agent-server/src/routes/kortix/pty.ts`,
  `src/app/server.ts`.
- Client core: `packages/sdk/src/core/terminal/`.
- CLI: `apps/cli/src/commands/sessions-shell.ts`.
- TUI: `apps/tui/src/features/terminal/`.

## Open after P0

- The web Terminal panel and the TUI side panel still speak the previous
  protocol. Moving them to `attachTerminal` gives them exact resume too.
- Not run on macOS or in a real terminal emulator: P0 was verified under a
  Linux pseudo-terminal against a cloud sandbox.
- A daemon restart still ends its shells. A client is told so. A shell that
  survives the restart is P4.
- The CLI writes an auto-picked default workspace into the stored active host
  also when `KORTIX_API_URL` and `KORTIX_TOKEN` point at another API
  (`apps/cli/src/project-bind.ts`, `packages/shared/src/host-config/config.ts`
  `setDefaultProject`). Persist it only when the two hosts are the same API.

## How to pick it up

1. Work in the worktree `../suna-local-terminal` on branch `local-terminal`.
2. Read `terminal-protocol.md` before changing either side of the wire.
3. Each phase is one pull request into `dev`.
