# Open Artifacts for MiniMax Code

[中文](README.zh-CN.md)

For MiniMax Code, MiniMax's desktop agent app (`MiniMax Code.app`, on macOS and Windows). Slide decks, design
canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as folders of files that
open in one local page where you view, edit and comment: `/open-artifacts slides …`, `design …`, `whiteboard …`,
`sheets …`, `data …`, `docs …`, `motion …` or `page …`. Needs Node.js 22.18+ on the PATH: MiniMax Code runs the
plugin's MCP server and hooks with the `node` it finds there.

It is a light plugin: MiniMax Code loads no plugin of more than 1024 files or 64 MiB, nor one whose paths use more than
ASCII letters, digits, `.`, `_` and `-`, and the runtime breaks those rules, so the plugin carries none. Its launcher
runs the Open Artifacts runtime already on the computer (the one Open Artifacts Desktop or the command line
registered), and downloads the plugin's own version the first time when there is none.

Written for MiniMax Code 3.1.24, from its code and its own plugin reader. It has been installed in the app, but no
session has used it yet: see [What was checked](#what-was-checked). Windows was not looked at beyond the project's CI.

## Install

One command, or Open Artifacts Desktop's **Agent plugins** in the sidebar (**Install**), installs the plugin that Open
Artifacts carries (the same version as your command line or Desktop; nothing is downloaded):

```bash
open-artifacts agents install minimax
```

Without Open Artifacts on the computer, run it with npx: `npx -y @openartifactsai/cli@latest agents install minimax`.

It copies the plugin folder to `~/.minimax/plugins/open-artifacts` itself, with `.open-artifacts-install.json` in it
(who installed it, which version, when); no MiniMax command is run, and MiniMax Code need not be running. Then start a
new session in MiniMax Code: it watches its plugins folder and loads a plugin copied there by itself, with no restart.
`open-artifacts agents list` shows the installed version and whether it needs an update.

MiniMax Code's data folder, whose `plugins/` the plugin goes in, is `MINIMAX_DATA_DIR` when it is set, else
`MAVIS_DATA_DIR`, else the folder MiniMax Code's settings moved its data to (`localRuntimeDataParentDir` in its desktop
settings store, then `<that folder>/.minimax`), else `~/.minimax` (on Windows too, `%USERPROFILE%\.minimax`). MiniMax
Code is found by its `.app` on macOS, and on any system by that data folder.

MiniMax Code reads every folder of its plugins folder, dot folders too, and loads only one plugin of a name. So the
command builds the new folder, and sets the old one aside, in the data folder beside `plugins/`, never in it. When
another folder there holds Open Artifacts too (the ZIP's `minimax/` folder copied under its own name, or the Claude
Code or Codex plugin copied there by hand, whose manifests MiniMax Code reads as well), `agents list` says so
(`minimax-name-taken`): remove that folder. MiniMax Code skips a link in its plugins folder, so a link in place of
`open-artifacts` (a checkout's `dist/plugins/minimax`, for one) is never loaded: `agents list` says so
(`minimax-link-skipped`), and the command never changes a link. A folder that came from the ZIP or a copy by hand is
replaced only after you agree: Desktop asks, and the command needs `--replace`.

There is no plugin repository for MiniMax Code: a plugin imported from GitHub in MiniMax Code is a copy of one commit
that it never updates, and the plugin marketplaces a person can add are a beta feature, off by default. By hand,
download `open-artifacts-minimax.zip` from [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases),
extract it and copy its `minimax/` folder to `~/.minimax/plugins/open-artifacts`. Keep that folder name: `agents`
looks for the plugin there, and under another name a later `agents install` would add a second Open Artifacts, which
MiniMax Code would not load. From a source checkout, `node scripts/build-plugins.mjs` writes `dist/plugins/minimax/`:
copy it, do not link it.

## Upgrade

`open-artifacts agents update minimax` (or **Update** in Desktop's **Agent plugins** in the sidebar;
`agents update --all` updates every app whose plugin is older), after you have updated Open Artifacts. It replaces
the folder with the new version; start a new session. A plugin you turned off in MiniMax Code stays off: MiniMax Code
keeps that by the folder's path, and the path stays the same.

By hand, replace the whole `~/.minimax/plugins/open-artifacts` folder with the `minimax/` folder of the new ZIP.

`open-artifacts agents uninstall minimax` (Desktop: **Uninstall**, asked first) removes the folder.

## What it adds

| Part | File | Does |
|---|---|---|
| Manifest | `.minimax-plugin/plugin.json` | MiniMax's own plugin format: the name `open-artifacts`, the version, a description and three example requests MiniMax Code shows, the category `Productivity`, the icon, and the files below |
| MCP server | `open-artifacts.mcp.json` | the server `open-artifacts`, with the `Artifact`, `ArtifactData` and `ArtifactComments` tools: `node ./skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness minimax --no-workspace` (stdio, through the local daemon), with 10 minutes for a call, the first start included |
| Hooks | `hooks/hooks.json` | `SessionStart`, `UserPromptSubmit` and `Stop` in Claude Code's format, each one command, `node "${MINIMAX_PLUGIN_ROOT}/skills/open-artifacts/scripts/open-artifacts.mjs" hook <event> --harness minimax`, with MiniMax's longest timeout, 10 seconds |
| Skill `open-artifacts` | `skills/open-artifacts/SKILL.md`, `reference/` | the skill every plugin carries, as it is |
| Launcher | `skills/open-artifacts/scripts/open-artifacts.mjs` | about 95 KB, Node's built-ins only: finds or downloads the runtime and runs it |
| Icon | `assets/icon.png` | |

MiniMax Code runs the MCP server from the plugin's folder, and the hooks from a read-only copy of the plugin it keeps
by the plugin's content, `<data>/v2/plugin-hook-cache/sha256-tree-v1-<digest>/` (their `MINIMAX_PLUGIN_ROOT`), with
`<data>/v2/plugin-data/hooks/open-artifacts` as their data folder. The plugin writes nothing in either.

Plus `LICENSE`, `NOTICE` and these two READMEs: 11 files, about 200 KB. The build fails when the plugin breaks one of
the rules MiniMax Code loads a plugin by (`miniMaxPluginProblems` in `packages/daemon/src/minimax-package.ts`: its
limits, plain ASCII paths, the manifest's fields, the MCP file, the hooks and the skill), for `dist/plugins/minimax/`
and for the copy the skill carries in `vendor/agent-plugins/minimax/`, which `agents install` copies.

## Pictures

MiniMax Code makes pictures with an image tool of its own, included with the app (its profile's
[`agentMedia`](../../docs/spec/profile.md#agentmedia)). So an artifact's instructions tell its agent to use that first,
at no extra cost to you, and store the file with `upload` (`provenance: {kind: "image", app: true}`); an image source
set up in Settings → Models makes what the app's tool cannot (reference pictures, a transparent background), or every
picture when you choose **Always this source** there
([Media](../../docs/settings.md#media-sound-pictures-and-video)).

## The runtime

The MCP server and the hooks run the launcher, which:

1. Picks the highest runtime on this computer, registered in `<home>/runtimes.json` (Open Artifacts Desktop and the
   command line register theirs) or in `<home>/runtime/<version>/`, whose version is at least the plugin's and whose
   Harness API versions fit, within your `runtime.pin`. `<home>` is `~/.agents/open-artifacts`.
2. When there is none, downloads exactly the plugin's version of `@openartifactsai/cli`, never the latest, as Doubao
   Work's plugin does ([its guide](../doubao/README.md#how-it-runs)): from the registry npm is set to, then
   `https://registry.npmjs.org/` when that one lacks the version (`OPEN_ARTIFACTS_REGISTRY`, or `runtime.registry` in
   `settings.json`, names the only one to use), checked against the registry's sha512 and unpacked into
   `<home>/runtime/<version>/`. It downloads nothing when the computer turns runtime downloads off or when your pin
   keeps out the plugin's version and every newer one; the call then says what to do in your own terminal.
3. Runs that runtime's command line with the same arguments, as harness `minimax`, with `OPEN_ARTIFACTS_PLUGIN_DIR`
   set to the plugin's folder (never taken for a workspace), and passes its exit code on. MiniMax Code's own
   credentials (`MCODE_PROVIDER_API_KEY`, and variables whose names start with `MINIMAX_`, `MAVIS_` or `MCODE_` and
   contain `TOKEN`, `KEY` or `SECRET`) are taken out of the runtime's environment; their values are never read.

A hook never downloads: MiniMax Code stops a hook after 10 seconds. With no runtime here a hook does nothing, so the
first session on a computer without one is registered only by its next hook, once the MCP server's first start has
downloaded the runtime.

To see which runtime runs, without downloading or starting anything:

```bash
node ~/.minimax/plugins/open-artifacts/skills/open-artifacts/scripts/open-artifacts.mjs runtime-path
```

## Where artifacts go

New artifacts go in the session's folder: `artifacts/<slug>`, owned by the session (`minimax:<session id>`). MiniMax
Code runs the hooks in that folder and names it in their input (`cwd`); where it puts a session that has no project
folder was not measured. In a Git checkout the daemon adds `artifacts/.gitignore` when it makes that folder, so they
stay out of `git status` (delete the file to track them).

MiniMax Code starts one MCP server in your home folder for all sessions. The server uses `--no-workspace` so
that folder does not become your project. When the hooks identify one session, Open Artifacts uses its folder.
Without a known workspace, the default is `~/OpenArtifacts/artifacts/<slug>`.

To keep artifacts under your own Open Artifacts folder instead (`~/OpenArtifacts/<project>/<slug>`), run
`open-artifacts config set artifactsLocation home` in your terminal. Whether MiniMax Code asks before its agent writes
outside the session's folder was not measured. See [Settings](../../docs/settings.md).

## Opening artifacts

`Artifact {action: "open", url}` opens the page in your computer's browser (the profile says `"open": "browser"`), and
the agent gives you the link (`view_url`) in its reply.

## Publish to a server

The plugin has no settings. Put the site in `~/.agents/open-artifacts/preset.json`
(`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`), or link one yourself with
`open-artifacts remote add <name> <https://host>`. A variable set in the environment MiniMax Code starts in reaches
the MCP server but not the hooks, and either may start the daemon, so `preset.json` is the reliable way. See
[the plugins README](../README.md#use-a-server-instead-of-this-computer).

## Send to agent

Comments and requests sent from the page reach the session that made the artifact:

- with your next message (`UserPromptSubmit`);
- when the session starts (`SessionStart`, as added context);
- at the end of a turn, by keeping it going (`Stop`).

Not while the session is idle: nothing can start a turn there (the profile says `wakesIdle: false`), and the page says
the session gets them on its next turn.

The hooks answer in the `claude-code` hook dialect, which MiniMax Code reads: `hookSpecificOutput.additionalContext`
for `SessionStart` and `UserPromptSubmit`, and `decision: "block"` with the messages as `reason` on `Stop`, which
MiniMax Code sends to the agent as a new message so the turn goes on (at most 8 times in a turn). The `Stop` of a
turn that went on (`stop_hook_active: true`) hands over what arrived meanwhile the same way, and ends the turn when
nothing waits.

The hooks have the session (`session_id`) and its folder, and register the session with it. MiniMax Code gives its
MCP server and its agent's own shell commands no session variable.
The daemon uses a process or recent hook only when it identifies one session. If several sessions match, check
`root` for the folder. The new artifact has no owner, and comments wait until a session takes it over.

## Pages that ask a model

The plugin's profile has no `generate`, so a page that asks a model (`use("sample")`) is not offered MiniMax's own
model unless MiniMax Code's MCP client declares sampling; such a page offers the others found on this computer.

## Limits

- **Variables set for the app.** MiniMax Code gives hooks only a short list of variables (`PATH`, `HOME`, `LANG`,
  `TERM`, `SHELL`, `USER`, the temporary folders, Windows' own, and its plugin and project folders), so
  `OPEN_ARTIFACTS_HOME` and the other `OPEN_ARTIFACTS_*` variables set for MiniMax Code reach the MCP server but not
  the hooks. With `OPEN_ARTIFACTS_HOME` set, the hooks and the MCP server would use two different homes: keep the
  default home with MiniMax Code, and put settings in `settings.json` or `preset.json` there.
- **Agent permissions.** MiniMax does not expose a known session marker (`sessionEnv` or `markers`). The CLI cannot
  identify MiniMax agent commands and therefore cannot enforce [agent permissions](../../docs/settings.md#agent-permissions)
  on them. Use MiniMax's own command approvals for sensitive operations.
- **Concurrent sessions** may need a handover for comments ([above](#send-to-agent)).
- **The first session** on a computer without a runtime: the hooks do nothing until the MCP server has downloaded one,
  so until the next hook registers the session its tool calls are tied to no session and no folder, and an artifact
  made then goes to your Open Artifacts folder.

## Troubleshooting

- `open-artifacts agents list` (or Desktop's **Agent plugins**) shows the plugin's version and state, and a note
  when another folder of MiniMax Code's plugins folder holds Open Artifacts too or when the plugin's folder is a link.
- The tools are missing in a new session: check the plugin is turned on in MiniMax Code's plugin settings, that `node`
  on the PATH is 22.18 or later, and what `runtime-path` ([above](#the-runtime)) says. The first start may still be
  downloading the runtime.
- `open-artifacts doctor --harness minimax`, run in the session's folder, says where its artifacts go and checks the
  plugin.

## What was checked

No session has used it in the app yet. On 2026-12-09, with MiniMax Code 3.1.24 on macOS:

- Its code was read for what the sections above say: the data folder and its plugins folder (watched; every folder
  read, dot folders too; links skipped; one plugin of a name), the manifests it reads and its own format's fields,
  the package limits and path rules, the MCP file and how the server is started (once, in the home folder, with the
  app's environment), and the hooks (events, a 10-second timeout, the variables they get, Claude Code's input and
  answers, a `Stop` that continues the turn at most 8 times).
- The built plugin loads with MiniMax Code 3.1.24's own plugin reader, with no diagnostics.
- The `minimax` end-to-end suite copies the plugin the skill carries to `~/.minimax/plugins/open-artifacts` under a
  temporary home and runs it as MiniMax Code runs it: each hook the command of `hooks/hooks.json` run by the system
  shell in a project folder, with MiniMax's input and only the variables MiniMax passes on; the MCP server started
  once in the home folder with the arguments of `open-artifacts.mcp.json`. The session is registered, an artifact
  made through the tools lands in the project's `artifacts/` owned by `minimax:<session id>`, and comments sent from
  the page come back with the next message and at the end of a turn. The `agents` suite installs, updates and
  removes it in a fake MiniMax Code. Unit tests cover the plugin's files, each of MiniMax's rules, the launcher, and
  the bridge with `--no-workspace`.
- `open-artifacts agents install minimax` in the running app: MiniMax Code loaded the plugin without a restart and
  started its MCP server once, in the home folder, with `--no-workspace`; the server listed `Artifact`,
  `ArtifactData` and `ArtifactComments`. MiniMax Code had made the hooks' read-only copy in
  `~/.minimax/v2/plugin-hook-cache/`. (The runtime it ran was a build of this change, not a released one.)

Still to check in the app:

1. A new session lists the skill and the `open-artifacts` MCP server.
2. Asking for a slide deck goes through the daemon, and the artifact lands in the session's folder's `artifacts/`,
   owned by `minimax:<session id>`. Where a session without a project keeps its folder, to note here.
3. The three hooks run: `SessionStart` registers the session; a comment sent from the page arrives with the next
   message; at the end of a turn, `Stop` keeps it going.
4. On a computer with no runtime, the MCP server's first start downloads it within its 10 minutes.
5. `open-artifacts agents update minimax` with a newer Open Artifacts: a new session runs the new version, and a
   plugin turned off stays off.
6. Windows.
