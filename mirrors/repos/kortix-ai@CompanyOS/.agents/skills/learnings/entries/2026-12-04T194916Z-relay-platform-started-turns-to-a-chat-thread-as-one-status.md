---
recorded: 2026-12-04T19:49:16Z
incident_date: 2026-12-04
---
# Relay platform-started turns to a chat thread as one status post, never one post per turn

**Rule:** A turn the platform starts in a Slack session (a colleague's report, a subagent finishing) edits its previous status post in place while that post is the newest in the thread. Only a person's reply or an explicit `slack send` starts a new post. Only the newest agent post in a thread carries the "Switch agent" / "Open in Kortix" buttons. This amends `2026-11-28T180233Z`: the report still reaches the thread, as one post.

**Trigger surface:** Changing `postInSessionThread`, `postFollowUpTurnEnd`, `answerFooter` or `retireOlderControls` in `apps/api/src/channels/slack/turn.ts`; adding a `system:*` source to `THREAD_FOLLOW_UP_SOURCES`; adding any automatic post into a chat thread; editing the Slack or Teams `TURN_INSTRUCTIONS` or the managed `kortix-slack` skill.

**Incident:** 2026-12-04, prod. An orchestrating agent in a Slack thread coordinated two worker sessions. After one human reply, six report turns posted six messages in about four minutes, each narrating internal state (worker ownership, pauses) and each ending with its own buttons. The founder called it "hardcore overcommunicating". Cause: #13261 posted every report turn's last message as a new post, and the prompt told the agent to keep the thread "lively" and "never silent".

**Enforcement:** `apps/api/src/__tests__/integration-slack-follow-up-turn-reply.test.ts` (db-suites, a stateful Slack fake): two reports in a row give 1 post and 1 edit; a person's reply ends the run; a `slack send` posts fresh and the status post above loses its buttons. `apps/api/src/__tests__/unit-slack-turn-finalize.test.ts` ("one set of buttons per thread"): a new answer removes the older post's buttons and keeps its body.
