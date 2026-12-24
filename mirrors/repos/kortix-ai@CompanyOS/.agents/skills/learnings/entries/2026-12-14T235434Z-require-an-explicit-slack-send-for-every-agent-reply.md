---
recorded: 2026-12-14T23:54:34Z
incident_date: 2026-12-14
supersedes: 2026-12-04T194916Z-relay-platform-started-turns-to-a-chat-thread-as-one-status.md
---
# Require an explicit Slack send for every agent reply

**Rule:** Only explicit Slack sends deliver agent replies. Turn ends can settle the Slack plan but must never copy transcript text to Slack. This also supersedes the automatic reply in `2026-11-28T180233Z`; an explicit send still works without a live plan, and a new reply still retires older controls.

**Trigger surface:** Slack turn completion, the shared turn-stream `end` handler, and Slack agent instructions.

**Incident:** A Slack turn's last assistant message was sent (or used to edit a status post) without an explicit Slack send, including on internal report turns.

**Enforcement:** `apps/api/src/__tests__/integration-slack-follow-up-turn-reply.test.ts` asserts silent completion for Slack and report turns, exactly one reply for explicit sends, and no transcript fallback after a rejected send.
