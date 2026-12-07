---
recorded: 2026-12-05T18:24:38Z
incident_date: 2026-12-05
---
# Never send a WebSocket close in the same instant as the last frames: let the reader close

**Rule:** When a server ends a WebSocket after a final message, the reader closes the
socket after it reads that message. The server closes only after a grace period if the
reader has not. Never call `send` for the last frames and `close` in the same tick on a
socket that crosses the sandbox proxy chain.

**Trigger surface:** Any daemon WebSocket handler that sends and closes in `open` or in an
exit path (`apps/kortix-sandbox-agent-server/src/app/server.ts`, `routes/kortix/pty.ts`),
and any new stream endpoint behind `apps/api/src/sandbox-proxy/ws-proxy.ts`.

**Incident:** 2026-12-05, a near-miss on a local stack with a real cloud sandbox. A
terminal attach to a shell that had already exited sent `start`, the output and `exit`,
then closed, all in the socket's `open` handler. The daemon's own test passed over a direct
connection. Through the API proxy and the provider edge, the client received the close
(`1000 pty exited (4)`) and none of the frames, so a fast command would have printed
nothing.

**Enforcement:** `EXIT_CLOSE_GRACE_MS` in `routes/kortix/pty.ts` (`sendExit`); the client
closes on `exit` (`packages/sdk/src/core/terminal/attach.ts`). Only a run through the real
proxy chain shows the failure: verify a new stream endpoint against a cloud sandbox, not
only against the daemon in-process.
