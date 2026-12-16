# Decisions — Kortix core v2 and the v2 UX

Decided by Marko on 2026-12-11 unless marked otherwise. Numbers match the notes on the team's design canvas.

| # | Decision |
|---|---|
| 1 | The product word is Agent. The UI never says "Bot" or "DM". "Bot" stays only in published wire names. |
| 2 | One config surface: the Agent modal replaces the agent admin page and the Bot modal. |
| 3 | A Kortix message behaves like a Slack message: it lands on the Board and wakes the agent. Slack, email and phone mirror into the same Board. |
| 4 | Review is one inbox, keyboard first: tasks of kind `review` (agents submit) and `gate` (rules stop). |
| 5 | The Vercel Board model is the primitive for channels and work: threads, typed posts, claimable tasks, custom renderers. |
| 6 | One sidebar: Review, Agents, Channels. Activity is hidden (⌘K); assigned tasks are a tab in Review. |
| 7 | The Agent modal is the config. Customize is a hidden admin overview whose rows open the same modal. |
| 8 | Only primary agents are visible. Helpers, subagents and program agents never show top level. |
| 9 | Chat platforms: the shared Kortix app by default; one click gives an agent its own Slack user. A Slack channel mirrors one Kortix channel. |
| 10 | Two words: Connections (an account plus a rule set) and Apps (Kortix Apps). An agent's own apps are tabs in its home. |
| 11 | The Board store is not a grantable resource. Agents get access to channels and people. |
| 12 | Templates are bundles: agent, hidden helpers, apps, channel, connections, skills, schedules. An agent's home has its own tabs and a default tab. |
| 13 | Agents ask for more access; only a person whose rights cover it grants it. Agents never approve. |
| 14 | Classic sessions keep working, one step away. |
| 15 | Change requests become Suggestions: write saves, read suggests, a person with write accepts in Review. Both change-request flags go at P9. |
| 18 | Personal and Team are only sharing: any member creates a personal agent and can share it. |
| 19 | My Kortix stays: the person's delegate. It acts as the person, creates agents, hands work off; it is not a router. |
| 20 | Two tracks: the functional core ships to every workspace; `kortix_v2_ux` is one binary switch for the complete new UX. |
| — | Using an agent gives its reach 1:1, so sharing an agent shares its reach; the share dialog shows it first. |
| M1–M5 | Owner decisions of 2026-12-10 in `../drive-access/` (PR #14147): git admin-only; roles grant administration only; YAML is the source of truth for rules; rule changes need manage; rules move into YAML at the switch. |
| AD36 | `/Agents` holds each definition (`/Agents/<name>.yaml`) and each agent's Drive folder (`/Agents/<name>/`) (#14199). Superseded by AD81 (Dimitrije, 2026-12-15, in `../drive-access/decisions.md`): one config folder, `/Config`, mirrors the repository (`/Config/agents/<name>.yaml`); `/Agents/<name>/` is only the agent's own Drive folder. |

Proposal, not decided: channels as `/Channels/<name>` paths in the same access tree.
