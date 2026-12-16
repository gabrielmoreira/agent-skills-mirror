---
name: kortix-bot
description: "How Kortix Bots (v1, flag `kortix_v2_ux`) work: a Bot is a primary agent of kortix.yaml (My Kortix built in), one 1:1 chat per person with rotation and a pointer note, child runs, per-agent Drive folder and capabilities, Needs you, the routes, SDK hooks and web UI; plus the retired v0 model and iMessage. Load WHENEVER you change, debug, review or explain anything under apps/api/src/projects/lib/agent-bots, apps/api/src/projects/lib/bots, apps/api/src/projects/routes/bots.ts or needs-you.ts, packages/api-contract/src/bots.ts, packages/ui/src/workspace/bots, the Bot hooks in packages/sdk/src/react/use-bots.ts, or the bots migrations."
---

# Kortix Bot (v1: Bots are agents)

A Bot is a primary agent of `kortix.yaml` (`primary: true`). My Kortix is the built-in Bot, listed first. Each person has one 1:1 chat with each Bot (`agent_chats`, one row per project, agent and person). Larger work runs in child sessions (`agent_chat_runs`). Each Bot keeps its files in the Drive folder `/Agents/<slug>`, mounted at `/drives/agent`. Per-Bot capabilities are vault, payments and browser; a new Bot starts with none.

Read `references/bots-as-agents.md` before you change Bot code: the decisions, data model, API (`/bots`, `/needs-you`, `/bot-runs`), runtime chat note, SDK, web UI, and the rules review added. `references/architecture.md` is the retired v0 model (v0 routes answer `410`). `references/imessage.md` describes Bots over iMessage, which still runs on v0 tables.

Code: `apps/api/src/projects/lib/agent-bots/`, `apps/api/src/projects/routes/bots.ts`, `routes/needs-you.ts`, `packages/api-contract/src/bots.ts`, `packages/ui/src/workspace/bots/`, `packages/sdk/src/react/use-bots.ts`, migration `packages/db/migrations/20261210094330822_agent_bots.sql`.

## Rules

- One chat per Bot and person. Never send a person to a session page to see Bot work.
- Flag off (`kortix_v2_ux`) must equal today's product: every v1 surface and hide rule checks the flag. `unit-feature-flags.test.ts` asserts the off state.
- Read the flag as `kortix_v2_ux`, never `kortix_bot`. `kortix_bot` is withdrawn into it (2026-12-15): it resolves equal to `kortix_v2_ux`, a stored `kortix_bot` on turns `kortix_v2_ux` on, and PATCH /features with `kortix_bot` writes `kortix_v2_ux`. The API still sends `kortix_bot` for released mobile builds, CLIs and boxes; `apps/mobile` and `apps/kortix-sandbox-agent-server` still read it.
- With `kortix_v2_ux` on, the v2 layout wins over the legacy `channels` sidebar (`chatSidebarLayout`). The legacy `channels` flag is hidden (operator-only) and goes with Spaces.
- A Bot's prompt is its agent's prompt. Never inject a second prompt; the runtime chat note (`kortix.agent.chat_note`) only adds chat context.
- Never widen a Bot's capabilities on a failure path: create, rotation and slug choice all fail closed.
- Update `references/bots-as-agents.md` in the same change as the behavior it describes.
