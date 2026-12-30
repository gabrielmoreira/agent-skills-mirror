# Bots = Agents: plan (v1, flag `kortix_v2_ux`)

Status: built, 2026-12-10, branch `bots-agents`. This file is the v1 spec; `architecture.md` describes the
retired v0 model. Update this file in the same change as the code.

Review-driven rules added while building (each has a test in `integration-agent-bots.test.ts` or
`agent-bots.test.ts`):

- A new Bot never reuses a slug that still has a profile, chat, IAM grant or `/Agents/<slug>` folder. A create
  that cannot read the manifest or the Drive listing answers `503` (`manifest_read` / `drive_read`).
- Create writes `capabilities: []` before the config write and never deletes it. A failed create leaves that inert
  row; a retry reuses the slug.
- Every permission check runs before the first write. A Bot made Personal gets an owner.
- The chat version hashes name, prompt, model and the drive switch; not the description. An unknown prompt (file
  read failed) or a missing stamp never rotates a chat; a kept chat with no stamp takes the current one.
- An unreadable prompt file serializes `instructions_unavailable: true` and refuses instruction writes (`409
  bot_prompt_unreadable`).
- A saved capability whose workspace flag is off stays stored; a stored `null` counts as every capability.
- My Kortix has no agent folder: no `drive_path`, `drive_enabled` refused.
- A Bot chat session may read (never write) earlier generations of its own chat (`session-visibility.ts`).

## 1. Problem

Kortix Bot v0 (merged, flag `kortix_v2_ux`, off by default) is a second entity next to agents. It has its own tables
(`bots`, `bot_members`, `bot_runs`, `bot_inbox_items`, `bot_channels`, `bot_handles`), its own instructions, access
rules, app limit, inbox and Drive folder. Agents already have most of that in `kortix.yaml` and IAM.

The duplication causes five concrete problems:

1. **Two prompts.** The Bot prompt goes into runtime_context `kortix.agent.instructions`. kortixd uses it *instead of*
   the agent's own prompt (`harness/pi/runtime.ts` `systemPrompt`). A Bot never runs its agent's prompt, skills
   description or identity.
2. **Two access models.** `bot_members` + `visibility` against agent IAM object grants. They can disagree.
3. **Two app limits.** `bots.blocked_connectors` against `agents.<name>.connectors`.
4. **Four "needs you" stores** in the UI: the Bot inbox, Review (`review_items` + change requests + connector calls),
   session asks (`/asks`) and notifications. The Bot inbox is in none of the counts.
5. **Context by rule.** The handoff copies the last 30 lines plus a model-written summary. The agent cannot read its
   own earlier chat, although every other session already does that through `kortix sessions log` (record mode).

## 2. Target model

**A Bot is a primary agent.** `agents.<slug>.primary: true` in `kortix.yaml` ("Show in sidebar") is the one predicate.
The agent slug is the Bot's id. A non-primary agent (a helper such as a viewer) never renders as a Bot.

| Concept | Lives in | Notes |
|---|---|---|
| Identity: name, description, color, avatar | `kortix.yaml` `title`, `description`, `color`, `avatar`; `BotMarkTile` (`PixelBotAvatar`) with deterministic slug fallback | No uploaded avatars: every Bot renders a procedural Sculptured Pixel Bot (40 shapes, 2D/3D finishes, live eyes/working/icons). My Kortix keeps `KortixLogo`. |
| Instructions | the agent's own prompt (`prompt` / `prompt_file`) | No second prompt. The chat behavior is a short platform note added after it. |
| Model, skills, tools, apps, secrets, subagents | the agent block, unchanged | The Bot modal edits these through the existing agent config routes. |
| Who may use it | agent IAM object grants (Share dialog) | Replaces `visibility` + `bot_members`. |
| Owner, Personal or Team | `agent_profiles.owner_user_id` (new, DB) | Platform-held. An agent cannot write it. |
| Per-agent switches: own Drive folder, capabilities | `agent_profiles` (new, DB) | DB, not `kortix.yaml`: `kortix.yaml` is agent-writable and these widen access. |
| The 1:1 chat | `agent_chats` (new): one durable chat per (agent, person) | Rotation, compare-and-set and idempotency keys come from v0 unchanged. |
| Background work | `agent_chat_runs` (new): child runs of a chat, with task steps | Same as `bot_runs`, keyed by the chat. |
| Files and memory | Drive folder `/Agents/<slug>`, mounted read-write at `/drives/agent` in every session the agent runs | On by default, one switch per agent. |
| Needs you | one feed: review items, change requests, connector calls, session asks, waiting goals, attributed to an agent | No Bot inbox table in v1. |

## 3. Decisions

`D` = decided. Rows marked "answered" were product questions the owner answered on 2026-12-09.

| # | Decision | Status |
|---|---|---|
| D1 | A Bot is a primary agent. Id = agent slug. No uuid table for identity: sessions, service accounts, phone/email bindings and paused agents already key on the slug. | D |
| D2 | One flag: `kortix_v2_ux`. v1 replaces v0 behind the same flag. Off = no Bots surface; agents work as today. | D |
| D3 | Chat: one durable chat per (agent, person). Shared multi-person conversations are Channels (later, flag `channels`). | D (answered 2026-12-09) |
| D4 | The chat runs the agent's own prompt. The API sets `kortix.agent_chat=true` plus `kortix.agent.chat_note` (the DM behavior, ≤ 4,000 chars). kortixd adds the note after the agent prompt. `kortix.agent.instructions` is no longer written for Bots. | D |
| D5 | Context: record mode (already the default). No size rotation while the model view restores. On an unavoidable rotation (gone, failed, agent prompt changed) the new session gets a pointer note: earlier session ids plus `kortix sessions log <id> -n 50 --json`. No last-N tail, no summary model call. | D |
| D6 | My Kortix: first in the Bots list, pinned, per-person, does work itself and hands off to other Bots with the `agent` tool. Not a router: the router was withdrawn on purpose (#14022). Its prompt stays platform-owned; its model is the workspace's default for the agent `mykortix` (`PUT /model-defaults`, scope `agent`, needs `project.model.write`), which its chat's model picker writes; its capability switches live in `agent_profiles`. | D (answered 2026-12-09) |
| D7 | Never zero Bots: My Kortix is always there when `builtin_agents.my_kortix` is on. No hard block on usage. The empty Bots area shows templates. | D |
| D8 | Personal vs Team. Personal = `owner_user_id` is you. Team = granted to the whole workspace or owned by someone else and granted to you. Any member may create a Personal Bot: the platform writes the agent with `primary: true`, grants it to the creator only, caps its grants at the creator's own rights (`findGrantEscalation`). Configure = owner or workspace admin. | D |
| D9 | v0 Bot data: keep the tables, stop reading them, no automatic conversion. v0 was wip and off by default. | D (answered 2026-12-09) |
| D10 | Agent config boundary (an agent edits only its own config plus an allow-list), Kortix API as a connector, the subagent-delegation fix: not in this branch. They belong to the config-authorization work that follows the config-volume migration. | D (answered 2026-12-09) |
| D11 | Per-agent capabilities (vault, payments, browser; email, phone and iMessage stay channel features): the workspace flag stays the availability switch; `agent_profiles.capabilities` decides per agent. A new Agent starts with the capabilities the workspace has on at create time, as an explicit list. My Kortix keeps today's behavior. | D |
| D12 | Needs you: a new read `GET /workspaces/:id/needs-you` unions the existing stores and attributes each item to the asking session's agent, rolled up to the primary agent through `parent_session_id`. No new table. The Review page and the review-system branch stay as they are. | D |
| D13 | Sessions: working sessions show under the Bot that owns them: the child runs of the caller's chats with it (`GET /bot-runs`, `GET /bots/:id/runs`). Root sessions that run a Bot directly are a follow-up. The DM chat sessions stay hidden from the root session list while the flag is on. | D |
| D14 | Channels / Spaces / Board: out of scope, stay behind `channels`. | D |

## 4. Data model (one additive migration)

```
kortix.agent_profiles   (project_id, agent_name) PK
  owner_user_id uuid null      -- creator of a Personal Bot; null = Team / pre-existing agent
  drive_enabled boolean not null default true
  capabilities jsonb not null default '[]'   -- subset of vault|payments|browser|email|phone|imessage
  created_at, updated_at

kortix.agent_chats      chat_id uuid PK
  project_id, agent_name, user_id              -- UNIQUE (project_id, agent_name, user_id)
  current_session_id text null UNIQUE (partial) -- one session serves at most one chat
  generation int not null default 0
  last_read_at timestamptz null                -- unread dot in the sidebar
  created_at, updated_at

kortix.agent_chat_runs  run_id uuid PK
  chat_id uuid FK agent_chats ON DELETE CASCADE
  session_id text UNIQUE, parent_session_id text null
  trigger text  -- chat | child
  title text, status text (running|done|failed), steps jsonb, requested_by_user_id uuid
  created_at, updated_at, finished_at
```

v0 tables stay untouched. A follow-up drops them after v1 has been on for internal workspaces.

## 5. API

All under `/v1/workspaces/:workspaceId`. Handlers in `apps/api/src/projects/routes/bots.ts`, logic in
`apps/api/src/projects/lib/bots/` (rewritten on agents). The wire names stay (`BOT_ROUTES`, `Bot`, `BotChat`):
the SDK surface is published, so v1 changes the source behind them and only adds fields.

| Route | v1 behavior |
|---|---|
| `GET /bots` | Primary agents the caller may run, My Kortix first. Each: slug, title, description, color, builtin, personal, owner, status, `last_message`, `needs_you_count`, `sessions_count`, `unread`. |
| `POST /bots` | Creates a primary agent (slug from the name), its `agent_profiles` row, and a grant to the creator. Template = initial prompt. |
| `GET/PATCH /bots/:slug` | Reads / writes the agent block through the agent config path (title, description, prompt, model) and the profile (drive, capabilities). |
| `POST /bots/:slug/chat` | `ensureAgentChat`: the caller's durable chat with the agent. Rotation rule from v0, pointer note instead of handoff. |
| `GET /bots/:slug/runs` | The working sessions of the caller's chat with this Bot, with task steps. |
| `POST /bots/:slug/read` | Marks the chat read (`last_read_at`). |
| `GET /needs-you` | The unified feed (D12), `?bot=<slug>` filter, segments `needs_you` and `resolved_today`. |
| `GET /bot-runs` | The child runs of all the caller's Bot chats, last 30 days (D13). |

v0-only routes (`/members`, `/inbox`, `/channels`, archive) answer from the agent model or `410 bot_route_retired`
where no equivalent exists. iMessage keeps working only where v0 data exists, and is re-keyed in a follow-up.

## 6. Runtime

- **Chat note** (`kortix.agent.chat_note`): how to talk in a DM, the sender line, files in `/drives/agent/Files`,
  background work with `agent` + `run_in_background`, questions through `question`, past context through
  `kortix sessions log`. kortixd appends it after the agent prompt. Older boxes ignore the key and keep the agent prompt.
- **Drive:** `planSessionDrives` mounts `/Agents/<slug>` at `/drives/agent` for every session whose agent is primary
  and `drive_enabled`, and for every non-primary child of such a session. A primary Bot started as a child mounts its
  own folder. My Kortix mounts none: its chat note uses the no-folder variant (files stay in `/workspace`). People who
  may run the agent read it; owners and admins write it. Independent of `shared_drives`.
- **Sender stamp:** kept for the multi-person case only (My Kortix and Personal chats have one person).

## 7. SDK (`packages/sdk`, TDD per the sdk skill)

- Keep: `useBots`, `useBot`, `useBotChat`, `useBotRuns`, `useCreateBot`, `useUpdateBot`. `Bot` gains optional fields.
- Add: `useNeedsYou({ agent? })`, `useMarkBotRead`, `useBotSessions(slug)`.
- Deprecate (JSDoc `@deprecated`, still exported): `useBotInbox`, `useResolveBotInboxItem`, `useBotChannels`,
  `useAddBotChannel`, `useRemoveBotChannel`, `useBotMembers`, `useAddBotMember`, `useRemoveBotMember`.

## 8. Web UI (`packages/ui/src/workspace/bots/`, flag `kortix_v2_ux`)

1. **Sidebar** (one layout whatever `sidebar_rail` / `agent_rail` say): **Bots** header (+ New, grid = All bots,
   ⋯ = templates) → Bot rows (pixel mark, name, last message, unread dot or needs-you count) → **Needs you N**
   grouped by kind, then "Resolved today N" folded → **Sessions** grouped by Bot, one-line rows plus a status line.
2. **All bots** page: Personal N / Team's bots N tabs, search, View templates, Create Bot; one card per Bot with its
   Needs you and Sessions.
3. **Bot page** = the DM: the v0 chat stack (`BotView`, `BotConversation`, `BotComposer`, task cards, right panel).
4. **Bot modal** (agent-first config): General (name, description, color, instructions, model), Access (share),
   Apps, Drive, Capabilities, Advanced (opens the full agent page). Workspace settings stay where they are.
5. **New agent** (sidebar +, agent rail, All agents page, Customize → Agents): one field, the name
   (`QuickAgentDialog`). `POST /bots` creates the Agent, the new row joins every cached list, and the dialog itself
   opens its DM (`/bot/<slug>`), where the person onboards it by chatting. No My Kortix session stands in between.
   A failed create keeps the dialog and the name. Flag off: the change-request modal (`CreateAgentModal`).

## 9. Not in this branch

- The agent config boundary, Kortix API as a connector, the subagent-delegation fix (D10).
- Channels / Spaces / Board (D14).
- A My Kortix router (D6).
- A Slack app per Bot. iMessage re-keying to agents.
- Mobile and TUI Bots surfaces. They keep today's agent and session views.
- Dropping the v0 tables.

## 10. Rollout and rollback

- Flag `kortix_v2_ux` per workspace. Off: no Bots surface, no `agent_chats` rows written, agents unchanged.
- Turning it off keeps every row. The DM sessions stay readable as normal sessions.
- Check every surface with the flag on and off, and with `sidebar_rail` and `agent_rail` each on and off.

## 11. Verification

- DB suites for `agent_chats` CAS and rotation, access (personal, team, admin, non-member).
- REST flow `tests/src/flows/bots.flow.ts`: create a Personal Bot, list, open chat, send, read back, needs-you item,
  flag off answers 403.
- Pure unit tests: rotation, pointer note, chat note, Needs-you attribution, Drive plan.
- Local stack + agent-browser: create a Bot from a template, chat, delegate a task, see it under Sessions, answer a
  question from Needs you, toggle the Drive folder, flag off.
