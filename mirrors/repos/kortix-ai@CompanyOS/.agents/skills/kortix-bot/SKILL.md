---
name: kortix-bot
description: "How the Kortix Bot (v0, flag `kortix_bot`) works end to end: the one shared chat per Bot, session rotation and the handoff brief, the sender stamp, sharing and access, the Bot's Drive folder and memory, background tasks (child runs) and their task cards, running-app previews in a task's own sandbox, the HTTP routes, the SDK hooks and the web UI. Load WHENEVER you change, debug, review or explain anything under apps/api/src/projects/lib/bots, apps/api/src/projects/routes/bots.ts, packages/api-contract/src/bots.ts, packages/ui/src/workspace/bots, the Bot hooks in packages/sdk/src/react/use-bots.ts, or the bots migration."
---

# Kortix Bot (v0)

A Bot is a teammate in a workspace. People talk to it in one shared chat. It does small work itself and hands larger work to background tasks (child sessions). It keeps its files and memory in the Drive folder `/Bots/<bot_id>`, mounted at `/drives/bot`.

Read `references/architecture.md` before you change Bot code. It covers, with the file behind each claim:

1. The model and the five ideas everything follows from.
2. The feature flag.
3. The data model (`bots`, `bot_members`, `bot_runs`, `bot_inbox_items`, `bot_channels`) and limits.
4. The HTTP API and the access rule (`use`, `configure`, `share`).
5. Opening the chat: `ensureBotChat`, rotation, the compare-and-set, repair.
6. The handoff brief and the conversation summary.
7. Sending a message and the sender stamp.
8. The Bot prompt.
9. Sharing and members.
10. Files and memory, and how the web app reads drive files.
11. Background tasks, task cards and running-app previews.
12. Connector limits.
13. The web UI.
14. The SDK.
15. Failure modes and known v0 gaps.
16. File map and terms.

`references/imessage.md` describes Bots over iMessage as built (v1; flag `kortix_bot` plus a configured iMessage provider, no flag of its own): the provider interface, pairing by code, routing, the reply path, security, and what v1 leaves out.

## Rules

- One chat per Bot. Never add a per-person chat or a second conversation page.
- Never send a person to a session page to see Bot work. Files open in the right panel; a task's app opens in the panel browser on the task's own sandbox.
- Only a platform-recorded Bot session gets Bot powers (`lib/bots/recorded.ts`). Client metadata never counts.
- A change to the Bot prompt that must reach existing chats raises `BOT_PROMPT_REVISION` in `lib/bots/prompt.ts`.
- Update `references/architecture.md` in the same change as the behavior it describes.
