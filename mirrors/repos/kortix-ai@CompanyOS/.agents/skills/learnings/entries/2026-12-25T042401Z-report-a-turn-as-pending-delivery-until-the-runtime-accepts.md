---
recorded: 2026-12-25T04:24:01Z
incident_date: 2026-12-25
---
# Report a turn as pending delivery until the runtime accepts it

**Rule:** A turn record exists before a model runs: a booting box holds its first prompt's turn as `delivering`, and so does a prompt POST in flight. The server's verdict says `pending_delivery` while every live turn is `delivering`, and a send the server has not answered for is pending too. Stop, admission and list status read `working`. A sign that the agent works also needs `pendingDelivery` to be absent.

**Trigger surface:** `deriveSessionWorking`, `projectServerWorking`, a list of workers, or any row, orb or label that says an agent works.

**Incident:** 2026-12-25, KRTX-6061. The verdict called a `delivering` turn running, so clients that trusted it showed a working agent for the whole start of a computer.

**Enforcement:** `session-working.test.ts`, `working-server.test.ts`, `integration-agent-chat-working.test.ts`, `bot-conversation-threads.test.ts`, mobile `agent-chat.test.ts`.
