---
recorded: 2026-11-30T15:11:18Z
incident_date: 2026-11-28
---
# Deliver an agent's prompt under the standing admission accepted, and tell the agent when it dead-letters

**Rule:** A server-side delivery must be judged on the same standing its admission accepted. When an agent session prompts a session it spawned and the row's person alone is refused by the proxy gate, forward under the author session's binding (`deliveryCredentialBinding`); every other row keeps `boundCredentialSessionId: null`. When an agent's message dead-letters, enqueue a notice to the author session (`undelivered-notice.ts`); a notice row never sends one. A private session's token acts for its creator only, at mint as at turn bind.

**Trigger surface:** Changing `postPrompt`, `continueSession`, the prompt route's admission, `canAccessSandboxSession`, `markCommandFailed`, or the `on_behalf_of` mint (`decideSessionOnBehalfOf`).

**Incident:** 2026-11-27..28, prod. An agent session shared with a colleague was re-bound to the colleague on the colleague's prompt. Its prompts to its own private children were admitted (202) and then dead-lettered at delivery with "Not authorized to access this session" (3 rows in 60 days); the agent never heard. The wake of those children minted tokens on behalf of the colleague in the owner's private sessions (7 of 9,656 private-session tokens in 30 days had `on_behalf_of` other than the creator).

**Enforcement:** `apps/api/src/__tests__/integration-agent-child-delivery.test.ts` (real gate: binding, no-binding rows, notice, no ping-pong) and `apps/api/src/projects/lib/on-behalf-of.test.ts` (private session acts for its creator only).
