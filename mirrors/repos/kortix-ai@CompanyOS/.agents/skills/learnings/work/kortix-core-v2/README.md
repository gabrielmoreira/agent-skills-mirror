---
title: Kortix core v2 and the v2 UX — volume-first core, Drive-style access for people and agents, Agents and Channels on a Board
status: planned (Marko, 2026-12-11); Track 1 in progress through config-volume/ and drive-access/; Track 2 starts from Bots v1 (#14105)
owner: Marko (intent); Dimitrije (Track 1, functional core); Jay (Track 2, v2 UX); Board core unowned
updated: 2026-12-11
---

# Kortix core v2 and the v2 UX

## Problem

- Workspace config lives in git. An agent that may change config clones every agent's config; an agent either edits nothing or edits everything.
- Access rules are spread over workspace roles, read scopes, Drive grants, the `kortix_permissions` block and change-request switches. One rule set can disagree with another.
- An agent is two things: an agent in `kortix.yaml` and a Bot with its own settings (#14105 kept both). Its chat shows a session's latest message instead of a conversation.
- Approvals live in several places: change requests, connector approvals, session questions, the Bot inbox.

## Goal

Two tracks. Track 1 ships to every workspace. Track 2 is one binary flag on top.

1. **Track 1 · Functional core (owner: Dimitrije).**
   - The workspace tree on Platinum volumes is the one source of truth. Every change is a version; any version can be restored.
   - Git is secondary: an admin-only, two-way sync after the fact (owner decision M1; see `../volume-first/`).
   - One access model for people, teams and agents: a level (none, read, write, manage) on a path, decided by one function, `pathLevel`, and enforced by one gate on every path (API, CLI, agent tool, `kortix` connector, session mounts, Board writes, connection calls).
   - Rules live in each agent's YAML file (M3). Changing them needs manage (M4).
   - An agent updates itself and the agents it was given write on. Write saves; read makes a Suggestion that a person with write accepts. An agent can ask for more access; only a person whose own rights cover it grants it.
2. **Track 2 · v2 UX behind `kortix_v2_ux` (owner: Jay).**
   - Off: today's product, unchanged (primary agents in the sidebar, session-based UX, every screen).
   - On: the complete new UX. Agents and Channels on a Board (Vercel Board model: channels, threads, typed posts, claimable tasks, custom renderers), sessions underneath and mostly hidden, one Review inbox, one Agent modal, one-click identity, apps as tabs, template bundles.
   - Variation flags under it are for tests only. It never switches the Track 1 backend.

The design is on the team's design canvas (boards G, F and 0–17; link in the team channel). Board names below refer to it.

## Track 1: what is done and what is next

Done on `dev`: Config Volume P0–P7 behind `config_volume`; Drive-style Access A0 (#14116), A1 (#14121), A2 (#14175), A3 (#14126, #14167), A4 (#14130, #14173), A5 (#14170, #14190), A6 SDK (#14197), the `/Agents` layout AD36 (#14199), replaced by one `/Config` folder (AD81, 2026-12-15).

Next, in order:

1. Merge #14147 (owner decisions M1–M5 into `../drive-access/`) and #14108 (`kortix config push` in the agent prompt).
2. A6 share dialog. It shows what an agent can reach before it is shared, because using an agent gives its reach 1:1.
3. A7: rule changes need manage. A refused rule change becomes an access request routed only to people with manage, with an optional time limit (`kortix access request / show / grant`).
4. Every Suggestion and held change is a Review task (kind `gate`). Agree the task shape with Track 2 first.
5. `/Channels/<name>` in the tree: read = read, write = post and claim tasks, manage = members, tabs, settings. The Board then needs no access system of its own.
6. Roles per M2: a role grants administration plus default levels on the config areas (`/Config`, `/Config/agents`, `/Config/skills`). Organizations choose whether members may create agents (write on `/Config/agents`), share them, make them workspace-wide, create channels. Custom roles exist (`role.create`, `kortix.role_permissions`).
7. Git import on an admin's push, as a new version checked at the pusher's level. P7 exports one way today.
8. A8, then P8 rollout, then P9: delete the git config path and both change-request flags.
9. Put the decision log (AD1–AD36) in `../drive-access/` and `../config-volume/`.

Today's UX must keep working on the new core in every workspace.

## Track 2: what Jay builds

Now:

1. Done on branch `agent-v2` (2026-12-15): rename `kortix_bot` to `kortix_v2_ux`; a test proves the off state equals today's product. `kortix_bot` is withdrawn into `kortix_v2_ux` (a stored `kortix_bot` carries over; PATCH with it writes `kortix_v2_ux`; it is still sent for released clients and boxes). The legacy `channels` flag is hidden from Settings and goes with Spaces. Tests: `apps/api/src/__tests__/unit-feature-flags.test.ts` ("kortix_v2_ux: one switch for the v2 UX"). Since KRTX-5877 the desktop icon rail is part of it too: `sidebar_rail` is withdrawn into `kortix_v2_ux`, the sidebar reads `kortix_v2_ux` for the rail, and a stored `sidebar_rail` changes nothing (a project that had only the rail on has no rail until it turns v2 UX on).
2. Bot → Agent in every UI string. Wire names (`/bots`, `useBots`) stay until the next SDK major.
3. Sidebar: Review, Agents (primary only, avatars), Channels. No Sessions or Activity list.
4. One Agent modal (Agent, Reach, Work, In Kortix, Advanced); `/admin/agents/:name` redirects into it.
5. Identity in the modal, one click each: `kortix_email`, `kortix_phone`, `kortix_slack`, iMessage, `kortix_browser`, `kortix_vault`, `kortix_payments`, the agent's Drive folder. Avatar: upload, generate, pixel mark.
6. New agent: template picker, then the agent's first chat with "Put <agent> to work".
7. Customize: hidden admin overview, agents first, rows open the Agent modal. Settings keeps Personal only.

After Board core:

1. Workspace on the Board: channels with configurable tabs (Board views, Kortix Apps, docs, URLs), agent 1:1s, renderers per post type.
2. Agent home with its own tabs and default tab; owned apps as tabs.
3. Review inbox: All, From agents, Gates, Assigned to me, Done; keyboard J K A R X H; the artifact rendered as itself; feedback goes to the agent.
4. Connections pane: one row per connection, account and rule set.
5. Template bundles: agent, hidden helpers, apps, channel, connections, skills, schedules.
6. Classic sessions one step away: ⌘K "New session with…", the agent's menu, "View work", `/sessions`.

Every check goes through `pathLevel` and the gate. Track 2 adds no access rules.

## Board core (no owner yet)

1. Board store: channels (an agent 1:1 is a two-member channel), threads, typed posts, tasks (ready, claimed with a lease, done, failed, depends on), every write an event in the event log. `agent_chats` become 1:1 channels, `agent_chat_runs` become tasks, Spaces tables are dropped.
2. `kortix board` CLI and SDK, verb for verb on `vercel board`: post, reply, edit, react, tasks add / claim / renew / complete / fail, wait, schedule, tabs, history, search. Replaces `kortix spaces`.
3. Mirrors and wake: `routeChannelMessage` (`apps/api/src/channels/core/conversation.ts`) writes Slack, email and phone into Board posts and syncs back. A 1:1 post, an @mention, a ready task or a schedule wakes the agent; one worker session per thread.
4. Review and gates as tasks: `kind=review` from agents, `kind=gate` from rules, access requests and Suggestions.
5. Slack identity per agent: the shared Kortix app by default; one click gives an agent its own Slack app. `/kortix agents` channel binding goes away.
6. Delete Spaces in the same release as Channels.

## Rules for every change here

1. One access function (`pathLevel`) and one gate. No feature adds a permission system.
2. A rule change writes the agent's YAML first (M3).
3. `kortix_v2_ux` off equals today's product; a test asserts it.
4. Track 1 never hides behind `kortix_v2_ux`.
5. A Suggestion, an access request and an agent submission share one Review task shape.
6. Flags are open for debate; the core is not.

## Open questions

`decisions.md` holds what is decided. Still open (Marko): the Board core owner; git two-way confirmed; member defaults; "using an agent gives its reach 1:1" confirmed; channels as `/Channels/<name>`; an owner who leaves (agent to an admin, archived until claimed); the name "My Kortix"; person-to-person chat in v1; a Drive folder for every agent by default.

## Files

- `apps/api/src/iam/path-access.ts` (`pathLevel`), `apps/api/src/iam/grant-escalation.ts`, `apps/api/src/iam/expiry-sweeper.ts`
- `apps/api/src/channels/core/conversation.ts`, `apps/api/src/channels/slack/persona.ts`
- `apps/api/src/projects/lib/agent-bots/`, `packages/ui/src/workspace/bots/`, `packages/sdk/src/react/use-bots.ts`
- `apps/api/src/feature-flags/registry.ts`

## Related

- `../config-volume/`, `../drive-access/`: Track 1, owned by Dimitrije.
- `../volume-first/`: the earlier intent (two-way git, no change requests) this plan keeps.
- `../change-request-auto-merge/`: replaced by Suggestions.
- `../../../kortix-bot/references/bots-as-agents.md`: Bots v1, the base for Track 2.
