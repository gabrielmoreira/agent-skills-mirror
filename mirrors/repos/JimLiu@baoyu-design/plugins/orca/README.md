# Open Artifact for Orca

[中文](README.zh-CN.md)

Orca runs coding agents (Claude Code, Codex, Cursor, Copilot, Antigravity and more) in its terminals. This plugin
connects them to Open Artifact inside Orca: the slide decks, designs, whiteboards, docs and dashboards they make open
as tabs in Orca's own browser, comments you send from a page reach the agent that made it even while it sits idle,
and a sidebar panel lists each workspace's artifacts.

It needs **Orca 1.4.276 or later**, **Node.js 22.18+**, and Open Artifact itself:

- the Open Artifact plugin of each agent you use (Claude Code, Codex, Cursor, Copilot, Antigravity; see
  [plugins](https://github.com/JimLiu/open-artifact/blob/main/plugins/README.md)), which brings the tools, the skill and the runtime; or
- the command line, `npm i -g @open-artifact/cli`, for agents that have no Open Artifact plugin (see
  [Other agents](#other-agents)).

## Install

In Orca, open Settings → Plugins, add `JimLiu/open-artifact-orca`, and approve it; or run
`orca plugin install JimLiu/open-artifact-orca` and run it again with the `--approve <fingerprint>` it prints. It is a **full-access plugin**
(`trusted-worker`): its worker runs in its own Node.js process with your user account's access, which is how it reaches
the local Open Artifact daemon. Orca shows what it asks for before you approve it:

| Capability | Used for |
|---|---|
| `agent:read` | which agent runs in which terminal, and whether it works, waits for you, or is done |
| `workspace:read` | the workspaces on this computer, to tell the daemon where each agent works |
| `terminal:send` | typing one fixed line into an idle agent's terminal (see [Comments while an agent is idle](#comments-while-an-agent-is-idle)) |
| `notifications:show` | saying once when page messages have waited five minutes |
| `settings:own` | the plugin's settings below |

From a source checkout: `node scripts/build-plugins.mjs --only orca --no-skill`, then
`orca plugin dev load dist/plugins/orca --approve <fingerprint>` (Orca prints the fingerprint; run `orca plugin validate dist/plugins/orca` first).

## What it does

- **Pages open in Orca.** When an agent opens an artifact, its page shows as a tab in Orca's browser, in that agent's
  workspace; a tab already showing the same artifact comes to the front instead of a second one. Turn off
  **Open pages in Orca** to use the system browser.
- **Agent status.** The plugin reports when an Orca session is working or idle, including changes that occur as the session connects.
- **Comments while an agent is idle.** When you send comments from a page, they wait in the session's inbox, and the
  agent's own hooks hand them over on its next turn. When that agent is **done** (not working, not asking a question,
  not waiting for permission), the plugin types one fixed line into its terminal and presses Enter, so the turn starts
  now. The line is the **Wake line** setting, never text from the page; nothing is typed while the agent works, asks
  or waits. Claude Code is left to its own plugin, whose monitor already starts that turn.
- **Sidebar panel.** The artifacts of the workspace in front, newest first, with the ones whose messages are waiting
  marked. Open one in Orca or in the system browser, or ask its idle agent to read them. When the daemon is not
  running, the panel starts it.
- **Status bar.** A bell shows how many artifacts have messages waiting for an agent that is busy, waiting for you, or
  has not taken them after five minutes; pressing it opens the panel. The command **Open Artifact: Ask idle agents to
  read their waiting messages** types the line for every idle one.

Only local workspaces take part: an agent on an SSH host or in WSL does not reach this computer's daemon.

## Settings

| Setting | Default | Does |
|---|---|---|
| Open pages in Orca | on | Show pages in Orca's browser; off: the system browser. |
| Wake idle agents | on | Type the wake line into a done agent's terminal when page messages wait for it. |
| Wake line | `Open Artifact: new messages from an artifact page are waiting. Handle them.` | The line typed. One line of printable text, at most 200 characters. |
| Agents | `claude,codex,cursor,copilot,antigravity` | The Orca agent kinds the plugin speaks for. |
| Other agents | off | Also speak for agents with no Open Artifact plugin (see below). |
| Orca command line | empty | The path to Orca's `orca` command, which opens the browser tabs; empty: found by itself. |

Pi, OMP and Hermes have adapters of their own and are never taken over.

## Other agents

An agent with no Open Artifact plugin (OpenCode, Gemini and others) reaches Open Artifact through an MCP server you add
yourself. The plugin does not add one: Orca would turn a plugin's server on for every agent, and an agent with its own
Open Artifact plugin would then have every tool twice, with artifacts made through the second copy owned by the wrong
session.

1. Install the command line, `npm i -g @open-artifact/cli`, so that `open-artifact` is on your `PATH`.
2. In Orca, open Settings → MCP servers and add a command server named `open-artifact`: command `open-artifact`, arguments
   `mcp --harness orca --session-env ORCA_PANE_KEY`.
3. Under its **Agents**, turn it on **only for those agents**. Leave **Share one process across agents** off: each agent
   needs its own process, which is how it learns its terminal.
4. Turn on **Other agents** in this plugin's settings.

Each terminal is one session (Orca's pane key). Such an agent has no hooks, so the line typed for it names the tool call
that hands it the messages.

## Where artifacts go

As for the agent's own plugin: in the folder the agent works in, `artifacts/<slug>`; agents reached through that MCP
server use the `orca` profile, which does the same. See [Settings](https://github.com/JimLiu/open-artifact/blob/main/docs/settings.md).
