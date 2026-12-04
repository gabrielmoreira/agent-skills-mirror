---
recorded: 2026-12-03T17:02:06Z
incident_date: 2026-12-03
---
# Attach a WebSocket client's message handler before it can open, and never await between open and the handler

**Rule:** A server-side WebSocket client attaches its `onmessage` handler (or a buffer that its real handler drains) before the socket can open. Never `await` anything between the `open` event and attaching the handler: a peer that speaks first (a `ready`, a hello) sends in the same tick as the open, and a message with no handler is dropped without an error.

**Trigger surface:** Writing or refactoring code that opens an outbound WebSocket and waits for the peer's first message: the phone media bridge to the voice relay (`apps/api/src/channels/phone/media.ts`), sandbox proxies, any relay or stream client.

**Incident:** 2026-12-03, dev. A refactor in #13503 read a database row between the relay socket's `open` and attaching its handler; the relay's `ready` was lost, so caller audio was never forwarded and the agent talked without hearing the caller. #13567 moved the read before the open, which passed locally (a cold relay sends `ready` late) but not on dev, where a warm relay sends `ready` with the open. #13584 buffers every message from socket creation. Blast radius: agent-voice phone calls on dev, behind the `phone_channel` flag, about 2.5 hours; prod untouched.

**Enforcement:** none yet: a live call on the local stack catches the cold case only. The enforcer to build is a test of `media.ts` with a fake relay that sends `ready` in its open handler, asserting the first caller frame is forwarded.
