# Open Artifacts for Orca

[中文](README.zh-CN.md)

Orca runs coding agents (Claude Code, Codex, Cursor, Copilot, Antigravity and more) in its terminals. This plugin
connects them to Open Artifacts inside Orca: the slide decks, designs, whiteboards, docs and dashboards they make open
as tabs in Orca's own browser, comments you send from a page reach the agent that made it even while it sits idle,
and a sidebar panel lists each workspace's artifacts.

It needs **Orca 1.4.276 or later**, **Node.js 22.18+**, and Open Artifacts itself:

- the Open Artifacts plugin of each agent you use (Claude Code, Codex, Cursor, Copilot, Antigravity; see
  [plugins](https://github.com/openartifactsai/open-artifacts/blob/main/plugins/README.md)), which brings the tools, the skill and the runtime; or
- the command line, `npm i -g @openartifactsai/cli`, for agents that have no Open Artifacts plugin (see
  [Other agents](#other-agents)).

## Install

`open-artifacts agents list` shows whether Orca has the plugin and which version (Desktop: **Agent plugins** in the
sidebar). The plugin is read from Orca's `~/Library/Application Support/orca/plugins/plugins.lock.json`, so on macOS
only. `open-artifacts agents install orca` (Desktop: **Install**) runs the command line inside the app,
`Orca.app/Contents/Resources/bin/orca plugin install openartifactsai/open-artifacts-orca@v<version>`, pinned to the
release of that Open Artifacts's version. That command line only hands the request to the running Orca, so a closed
Orca is opened first, in the background (the app you are using stays in front); only if it cannot be opened does the
action stop and say to open Orca. The first install stops before anything is written, with what the plugin asks for (below) and a fingerprint: approve it with
`open-artifacts agents install orca --approve <fingerprint>` (Desktop asks you). After Open Artifacts is updated,
`agents update orca` (Desktop: **Update**) installs the newer release the same way, and keeps your approval when it
asks for nothing new; `agents uninstall orca` runs `orca plugin uninstall`. A plugin of the same name from another
repository is replaced only with `--replace`, once the new one is in. `open-artifacts agents guide orca` prints the
steps below.

In Orca, open Settings → Plugins, add `openartifactsai/open-artifacts-orca`, and approve it; or run
`orca plugin install openartifactsai/open-artifacts-orca` and run it again with the `--approve <fingerprint>` it prints. It is a **full-access plugin**
(`trusted-worker`): its worker runs in its own Node.js process with your user account's access, which is how it reaches
the local Open Artifacts daemon. Orca shows what it asks for before you approve it:

| Capability | Used for |
|---|---|
| `agent:read` | which agent runs in which terminal or chat, and whether it works, waits for you, or is done |
| `workspace:read` | Orca's workspaces and the computer each runs on, to tell the daemon where each agent works |
| `notifications:show` | saying once when page messages have waited five minutes |
| `settings:own` | the plugin's settings below |

From a source checkout: `node scripts/build-plugins.mjs --only orca --no-skill`, then
`orca plugin dev load dist/plugins/orca --approve <fingerprint>` (Orca prints the fingerprint; run `orca plugin validate dist/plugins/orca` first).

## Switching from `open-artifact`

Up to 0.22 the plugin was **Open Artifact** (`open-artifact`). It keeps working until you switch. `open-artifacts agents
migrate orca` (Desktop: **Migrate**) installs the new one (with `--approve <fingerprint>` the first time), then removes
the old one. By hand, remove it in Settings → Plugins, then install `openartifactsai/open-artifacts-orca` as above. If you added the MCP server for
[other agents](#other-agents) with the command `open-artifact`, install `@openartifactsai/cli` and change the server's
name and command to `open-artifacts` (the old command works for as long as `@open-artifact/cli` stays installed).

## What it does

- **Pages open in Orca.** When an agent opens an artifact, its page shows as a tab in Orca's browser, in that agent's
  workspace; a tab already showing the same artifact comes to the front instead of a second one. Turn off
  **Open pages in Orca** to use the system browser.
- **Agent status.** The plugin reports when an Orca session is working or idle, including changes that occur as the session connects.
- **Comments while an agent is idle.** When you send comments from a page, they wait in the session's inbox, and the
  agent's own hooks hand them over on its next turn. When that agent is **done** (not working, not asking a question,
  not waiting for permission), one fixed line is typed into its terminal, or sent to its chat as a message, so the turn
  starts now, in whichever workspace the agent is. The line is the **Wake line** setting, never text from the page;
  nothing is sent while the agent works, asks or waits. The Open Artifacts daemon sends it with Orca's command line; the
  plugin tells it which terminal the agent is in and what you set here. Chats need Orca 1.4.287 or later, and an agent
  whose hooks know its chat: Codex and Hermes run several chats in one process, so their chats get the comments with
  their next turn. Claude Code is left to its own plugin, whose monitor starts that turn once the session has used the
  `/open-artifacts` skill; a Claude Code session that never did gets the comments with its next turn. An Open Artifacts
  too old to do this is named in the panel; until it is updated, comments wait for the agent's next turn.
- **Sidebar panel.** The artifacts of the workspace in front (it follows when another comes to the front), newest first, with the ones whose messages are waiting
  marked. Open one in Orca or in the system browser, or ask its idle agent to read them. When the daemon is not
  running, the panel starts it. For a workspace on another computer it says so instead (see
  [Remote Orca servers, SSH and WSL](#remote-orca-servers-ssh-and-wsl)).
- **Status bar.** A bell shows how many artifacts have messages waiting for an agent that is busy, waiting for you, or
  has not taken them after five minutes; pressing it opens the panel. The command **Open Artifacts: Ask idle agents to
  read their waiting messages** sends the line to every idle one, also with **Wake idle agents** off.

Starting a new session in Orca does not need this plugin. While Orca runs, an artifact's page offers each agent Orca
has installed as **New session in Orca · Claude**, **Orca · Cursor** and so on, with the models and efforts
`orca agent models` lists. The daemon starts the one you pick with `orca agent launch`, in the Orca workspace that
contains the artifact's project (a folder no workspace contains is added as a folder workspace first), and the new
session takes the artifact over. See [Harness API](https://github.com/openartifactsai/open-artifacts/blob/main/docs/spec/harness-api.md#other-http-routes-an-adapter-uses).

## Remote Orca servers, SSH and WSL

The plugin works for the workspaces on the computer Orca's desktop runs on. An agent on a paired Orca server
(`orca-ide serve`), on an SSH host or in WSL uses the Open Artifacts installed where it runs, not this computer's. For
such a workspace the panel says so, and the plugin shows no list or bell for it and has no agent woken there: Orca
shows only the desktop's own plugins, and its server runs none.

For a paired Orca server, install Open Artifacts on the server as you would here: the Open Artifacts plugin of each
agent you use there, which brings the runtime, or `npm i -g @openartifactsai/cli` for agents that have none. Then:

- **Pages.** A server with no screen has no browser to open, so its daemon opens an agent's page with Orca's command
  line instead (`orca` in Orca's terminals or `~/.local/bin/orca`, or `orca-ide`; `OPEN_ARTIFACTS_ORCA` names another
  path, or `off`). The page comes up as a tab in Orca's browser on this computer, in the workspace that holds the
  agent's folder. Orca carries the tab's `127.0.0.1` traffic to the server, so the page comes from the server's
  daemon. The agent's tool result says `opened_in: "orca"`; when no paired desktop shows browser pages, the agent
  gives you the link instead. A server with a screen of its own (a desktop reached over remote desktop or VNC) does the
  same for an agent in one of Orca's terminals or chats: its daemon asks Orca's command line (`orca status`) whether that Orca
  is a server, and when it is, the page goes to Orca, not to that screen's browser. In the daemon's environment on the
  server, `OPEN_ARTIFACTS_BROWSER=none` turns automatic opening off, and `OPEN_ARTIFACTS_BROWSER=orca` sends every page
  an agent opens to Orca. This plugin's settings do not apply there.
- **Comments.** Claude Code's own plugin starts an idle session's turn by itself. For the other agents the server's
  daemon does what this computer's does here, with no plugin to ask: when page messages wait for an agent in one of Orca's terminals and the
  agent is **done**, it types one fixed line into that terminal with Orca's command line (`orca worktree ps` to see the
  agent, `orca terminal send` to type), so the turn starts now. An agent in one of Orca's chats gets the line as a
  message (`orca agent send`, in Orca 1.4.287 and later). Nothing is typed or sent while the agent works, asks or
  waits, and the line is never text from the page. The agent's Open Artifacts hooks tell the daemon which terminal or
  chat it is in (`ORCA_PANE_KEY`, `ORCA_AGENT_SESSION_ID`); an agent reached through the MCP server below gets a line
  that names the tool call to make. This takes the place of a profile's own nudge (Codex's `codex queue`) for a session
  in Orca. A terminal or chat runs one agent at a time: once another agent starts in it, nothing more is sent there for
  the one before, whose messages wait in its inbox for its next turn. Chats whose agent shares one process with other
  chats (Codex, Hermes) are not told which chat they are: their messages wait for the next turn too. On the server, `open-artifacts config set orca.wakeIdleAgents off` turns it off
  (`auto`, the default, is on in chats, and in terminals where Orca is a server or the computer has no screen; `on` everywhere), and
  `orca.wakeLine` sets the line.
- **The library.** Open the daemon's address in Orca's browser, in a workspace on the server:
  `http://127.0.0.1:4800/`, or the next free port when 4800 is taken. `open-artifacts daemon status` on the server
  prints it (`url`). `open-artifacts config set serverPort <port>` picks another port, from the daemon's next start.

## Settings

| Setting | Default | Does |
|---|---|---|
| Open pages in Orca | on | Show pages in Orca's browser; off: the system browser. |
| Wake idle agents | on | Send the wake line to a done agent, in its terminal or chat, when page messages wait for it. Off: none is sent by itself. `open-artifacts config set orca.wakeIdleAgents off` turns it off for every Orca on this computer. |
| Wake line | `Open Artifacts: new messages from an artifact page are waiting. Handle them.` | The line sent. One line of printable text, at most 200 characters, not starting with `-`. Unchanged, it is the daemon's `orca.wakeLine`. |
| Agents | `claude,codex,cursor,copilot,antigravity` | The Orca agent kinds the plugin speaks for. |
| Other agents | off | Also speak for agents with no Open Artifacts plugin (see below). |
| Orca command line | empty | The path to Orca's `orca` command, which opens the browser tabs and sends the wake line; empty: found by itself. |

Pi, OMP, OpenCode and Hermes have adapters of their own and are never taken over.

## Other agents

An agent with no Open Artifacts plugin (Gemini and others) reaches Open Artifacts through an MCP server you add
yourself. The plugin does not add one: Orca would turn a plugin's server on for every agent, and an agent with its own
Open Artifacts plugin would then have every tool twice, with artifacts made through the second copy owned by the wrong
session.

1. Install the command line, `npm i -g @openartifactsai/cli`, so that `open-artifacts` is on your `PATH`.
2. In Orca, open Settings → MCP servers and add a command server named `open-artifacts`: command `open-artifacts`, arguments
   `mcp --harness orca --session-env ORCA_PANE_KEY`.
3. Under its **Agents**, turn it on **only for those agents**. Leave **Share one process across agents** off: each agent
   needs its own process, which is how it learns its terminal.
4. Turn on **Other agents** in this plugin's settings.

Each terminal is one session (Orca's pane key). Such an agent has no hooks, so the line typed for it names the tool call
that hands it the messages.

## Where artifacts go

As for the agent's own plugin: in the folder the agent works in, `artifacts/<slug>`; agents reached through that MCP
server use the `orca` profile, which does the same. See [Settings](https://github.com/openartifactsai/open-artifacts/blob/main/docs/settings.md).
