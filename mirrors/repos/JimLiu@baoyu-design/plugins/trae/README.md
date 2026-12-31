# Open Artifacts for Trae

[简体中文](README.zh-CN.md)

For Trae, ByteDance's AI IDE (`Trae.app`, the international edition). Slide decks, design canvases, whiteboards,
spreadsheets, data dashboards, docs, animated films and design systems, each a folder of files that opens in one local
page where you view, edit and comment: `/open-artifacts slides …`, `design …`, `whiteboard …`, `sheets …`, `data …`,
`docs …`, `motion …` or `page …`. Needs Node.js 22.18+ on the PATH: Trae runs the plugin's MCP server and hooks with the
`node` it finds there.

Trae does not document its plugin format. This plugin is written for Trae 3.6.38 on macOS, from what the app itself
loads and from its code: see [What was checked](#what-was-checked), which also says what was not. The
[Trae plugin](https://docs.trae.ai/plugin/what-is-trae-plugin) in Trae's docs is something else: ByteDance's extension
for VS Code and JetBrains IDEs, which this plugin does not cover.

## Install

One command, or **Install** in **Agent plugins** in the sidebar of Open Artifacts Desktop, puts in the plugin Open
Artifacts carries (the version of your command line or Desktop; nothing is downloaded):

```bash
open-artifacts agents install trae
```

Without Open Artifacts on the computer, run it with npx: `npx -y @openartifactsai/cli@latest agents install trae`.

It does two things, and Trae need not be running:

1. Copies the plugin folder to `~/.trae/plugins/local/open-artifacts/current`, with `.open-artifacts-install.json` in it
   (who installed it, which version, when).
2. Adds three [hooks](#hooks) to `~/.trae/hooks.json`, Trae's hooks for every project, since Trae takes none from a
   plugin. Your own hooks there stay as they are. A file that is not JSON Trae reads is never written: the command stops
   with `trae_hooks_unreadable`, before anything changes.

Then quit Trae and open it again, or open a new window: Trae looks for plugins when a window opens.

### Where Trae shows it

It is a plugin of Trae's, with a skill and an MCP server, but Trae shows only its parts:

| In Trae | Shows |
| --- | --- |
| The chat box, **+ → Skills** | the skill `open-artifacts` |
| **Marketplace → Manage → MCP** | the server `open-artifacts` |
| **Marketplace → Manage → Plugins** and **Skills**, and **+ → Plugins** in the chat box | nothing of it |

The last row is Trae's choice: those lists hold only the plugins your account added from Trae's Marketplace, whatever a
plugin on the computer says in its manifest. We found no way to submit a plugin to that Marketplace.

`open-artifacts agents list` shows the version installed and whether it needs an update. It also says when the hooks are
missing (`trae-hooks-missing`: **Repair** adds them) and when Trae has another copy of Open Artifacts
(`trae-other-copy`). Trae loads every marketplace folder in `~/.trae/plugins/`, and of several versions of one plugin the
newest, so remove the other one.

### By hand

There is no plugin repository for Trae. Download `open-artifacts-trae.zip` from
[GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases), extract it, and copy its `trae/` folder to
`~/.trae/plugins/local/open-artifacts/current` (on Windows, `%USERPROFILE%\.trae\…`). The last folder is needed: Trae
does not load a plugin that is right in `open-artifacts/`. From a source checkout, `node scripts/build-plugins.mjs`
writes the same folder, `dist/plugins/trae/`.

Then add the hooks to `~/.trae/hooks.json`. When the file is not there, make it with this; when it is, add each entry to
the list of its event:

```json
{
  "version": 1,
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"$HOME/.trae/plugins/local/open-artifacts/current/skills/open-artifacts/scripts/open-artifacts.mjs\" hook SessionStart --harness trae",
            "timeout": 30
          }
        ]
      }
    ],
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"$HOME/.trae/plugins/local/open-artifacts/current/skills/open-artifacts/scripts/open-artifacts.mjs\" hook UserPromptSubmit --harness trae",
            "timeout": 30
          }
        ]
      }
    ],
    "Stop": [
      {
        "loop_limit": 10,
        "hooks": [
          {
            "type": "command",
            "command": "node \"$HOME/.trae/plugins/local/open-artifacts/current/skills/open-artifacts/scripts/open-artifacts.mjs\" hook Stop --harness trae",
            "timeout": 30
          }
        ]
      }
    ]
  }
}
```

A copy made by hand is replaced by `agents install trae` only when you agree (Desktop asks; `--replace` in a terminal).

### The China edition

`Trae CN.app` keeps its data in `~/.trae-cn`. `agents install trae` does not look for it, and nobody has tried this
plugin there. If it loads plugins as the international edition does, the steps by hand work with `.trae-cn` in place of
`.trae`, in the folder and in the three commands.

## Upgrade and uninstall

Update Open Artifacts, then run `open-artifacts agents update trae` (or **Update** in Desktop's **Agent plugins**;
`agents update --all` updates every app whose plugin is older) and open a new window. The folder's path stays the same,
so the hooks do too. By hand, replace the whole `current` folder with the `trae/` folder of the new ZIP.

`open-artifacts agents uninstall trae` (Desktop: **Uninstall**, asked first) removes the folder and takes the three hooks
out of `~/.trae/hooks.json`; a file that held only those is deleted.

## What it adds

| Part | File | What it does |
|---|---|---|
| Manifest | `.trae-plugin/plugin.json` | the name, the version, a description, the icon, and the two paths below |
| MCP server | `.mcp.json` | the server `open-artifacts`, with the `Artifact`, `ArtifactData`, `ArtifactComments` and `ShowArtifact` tools: `node ./skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness trae --no-workspace` (stdio, through the local daemon) |
| Skill `open-artifacts` | `skills/open-artifacts/` | the skill, which says how to begin with the tools, with the runtime and the editors in `vendor/` |
| Icon | `assets/icon.png` | |

Trae starts one MCP server per window, in the plugin's folder, so the server names no folder of its own
(`--no-workspace`). `${workspaceFolder}` in its arguments would give it the window's, but Trae does not start a server
that uses it in a window with no folder open.

## Where artifacts go

New artifacts go in the chat's folder: `artifacts/<slug>`, owned by the chat (`trae:<session id>`). Trae names the chat
with each tool call (`chatSessionId`), and the hooks have told the daemon which folder that chat works in. Without the
hooks, or in a window with no folder, new artifacts go to `~/OpenArtifacts/artifacts/<slug>`. To keep all of them there,
turn that on in the page's settings or run `open-artifacts config set artifactsLocation home` in your terminal
([settings](../../docs/settings.md)).

The agent shows a page by its link, in your browser.

## Send to agent

Trae cannot start a turn by itself for a comment. What you send from a page reaches the chat that owns the artifact:

- in the result of the agent's next Open Artifacts call, while it works;
- at the end of the turn: the `Stop` hook has the agent go on with it (at most 10 times in a row, the hook's
  `loop_limit`);
- with your next message, or when the chat is opened again, when it was idle.

### Hooks

| Event | What it does |
|---|---|
| `SessionStart` | registers the chat and its folder, and gives what waits for it |
| `UserPromptSubmit` | gives what waits, with your message |
| `Stop` | gives what came while the agent worked, and has it go on |

They answer in the `claude-code` hook dialect, which Trae reads.

## Limits

- **Two copies of the hooks.** Trae can also import plugins and hooks of Claude Code and Codex (the switches under
  **Load Settings** in its settings). With Open Artifacts installed in one of those and its switch on, Trae may run that
  app's hooks and server too, which then speak for the other app. Turn the switch off, or keep one of the two.
- **Agent permissions.** Commands Trae's agent runs carry `TRAE_CHAT_SESSION_ID`, so
  [what an agent may not do](../../docs/settings.md#agent-permissions) is refused there too: `agents install`, for one,
  is yours to run in a terminal of your own.
- **Sharing server.** The plugin has no settings: name a server in `preset.json`
  ([connecting agents](../../docs/connecting-agents.md)).
- **A page that asks a model** (`use("sample")`) is offered Trae's own model only if Trae's MCP client declares sampling.

## When something is wrong

- `open-artifacts agents list` says what is installed, whether the hooks are there, and whether there is another copy.
- The tools are missing: open a new window, look for `open-artifacts` in **Marketplace → Manage → MCP**, and check that
  `node --version` in a terminal is 22.18 or later.
- Comments do not arrive: run `open-artifacts agents repair trae`.
- `open-artifacts doctor --harness trae`, run in the project's folder, says where its artifacts go and checks the daemon.

## What was checked

On 2026-12-22, with Trae 3.6.38 (international, signed in) on macOS:

- Trae loaded the built plugin from `~/.trae/plugins/local/open-artifacts/current` when a window opened, and started its
  MCP server within seconds, in a window with a folder and in one with none. It listed the tools, and **Manage → MCP**
  shows the server connected. With only the plugin installed, the chat box's **+ → Skills** menu lists `open-artifacts`.
- A plugin right in `open-artifacts/`, one whose servers are written in the manifest, and a server with
  `${workspaceFolder}` in a window with no folder were tried: the first two are not loaded, the last does not start.
- The `agents` end-to-end suite installs, updates and removes it in a fake Trae, then runs the `SessionStart` hook by the
  command in `hooks.json` and the MCP server from `.mcp.json`, with the input Trae gives by its code: the artifact lands
  in the chat's folder. Unit tests cover the files, the hooks' answers and what happens to a hooks file of your own.

Read from Trae's code, and not yet seen in a chat:

- that `chatSessionId` in a tool call, `session_id` in a hook's input and `TRAE_CHAT_SESSION_ID` are the same id. If they
  were not, artifacts would go to `~/OpenArtifacts` and comments would wait for the chat's next call;
- that Trae runs the hooks in `~/.trae/hooks.json` and goes on after a `Stop`;
- the card `ShowArtifact` shows in a chat.

Not tried: Windows (beyond the project's CI), Linux, and the China edition.
