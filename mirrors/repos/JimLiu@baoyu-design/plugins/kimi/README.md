# Open Artifacts for Kimi Work

[中文](README.zh-CN.md)

For Kimi Work, Moonshot AI's desktop agent app (`Kimi.app`). Slide decks, design canvases, whiteboards, spreadsheets,
data dashboards, docs, animated films and design systems as folders of files that open in one local page where you
view, edit and comment: `/open-artifacts slides …`, `design …`, `whiteboard …`, `sheets …`, `data …`, `docs …`,
`motion …` or `page …`. Kimi Work runs the plugin with the Node.js it carries.

Written for Kimi Work 3.2.31 on macOS, from its code, its own command line and its plugin checks. It has not been
checked in the running app yet: see [What was checked](#what-was-checked). Windows was not looked at.

## Install

On macOS, one command, or Open Artifacts Desktop's **Agent plugins** in the sidebar (**Install**), registers the plugin
that Open Artifacts carries (the same version as your command line or Desktop; nothing is downloaded):

```bash
open-artifacts agents install kimi
```

It assembles the plugin in a folder it keeps, `<home>/agent-plugins/kimi`, and runs Kimi Work's own command line, the
one inside the app, to register that folder in Kimi Work's Personal plugins:

```bash
DAIMON_BUNDLE_NODE_BIN=/Applications/Kimi.app/Contents/Resources/resources/runtime/node \
  /Applications/Kimi.app/Contents/Resources/resources/daimon-bundle/bin/kimi-daimon \
  kimi-plugin register-personal <home>/agent-plugins/kimi --share-dir <share> --json
```

`DAIMON_BUNDLE_NODE_BIN` names the Node.js the app carries, which the command line needs. `<share>` is Kimi Work's
share folder: `~/Library/Application Support/kimi-desktop/daimon-share`, or the one Kimi Work's
`daimon-storage.json` names, or `KIMI_SHARE_DIR` when it is set. Registering needs no sign-in, and Kimi Work need not
be running.

Registering does not install it. Then, in Kimi Work, open **Plugins**, the **Personal** tab, and install
**Open Artifacts** (+); chats use it without a restart. Until you do, `open-artifacts agents list` shows the
registered version with a note saying so. Only the command line inside the app is used: a `kimi` on your PATH is
Kimi Code's own command line, which keeps its own folder. `OPEN_ARTIFACTS_KIMI_BIN` names another `kimi-daimon`.

When Kimi Work already has a plugin named `open-artifacts` installed from somewhere else (not from its Personal
plugins), it refuses to register one under the same name: uninstall that one in **Plugins**, the **Installed** tab,
then run the command again; the command says so (`kimi_installed_elsewhere`). When **Open Artifacts** is registered in
the Personal plugins from another folder, Open Artifacts registers its own folder instead only after you agree:
Desktop asks, and the command needs `--replace`.

`open-artifacts agents guide kimi` (Desktop: **Steps**) prints the steps to do it yourself: assemble the folder
(`open-artifacts agents prepare kimi`, Desktop: **Prepare the Folder**), run the command above, and install it in
**Plugins**, **Personal**. On other systems, where it is not known where Kimi Work keeps its files, Open Artifacts
does not look for it.

There is no plugin repository for Kimi Work: Kimi Work does not check a plugin installed from GitHub for updates, so
a repository would bring none. The plugin is also in `open-artifacts-plugins.zip` on
[GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases) (its `kimi/` folder): extract it to a
permanent location and register that folder with the command above.

## Upgrade

`open-artifacts agents update kimi` (or **Update** in Desktop's **Agent plugins** in the sidebar;
`agents update --all` updates every app whose plugin is older), after you have updated Open Artifacts. It assembles
the folder again, at the new version, and registers it again. Kimi Work reads the version in the folder each time it
lists its plugins, so it now offers an update: in **Plugins**, the **Personal** tab, click **Update** on
**Open Artifacts**. While a chat runs, Kimi Work defers the update until the chat finishes. Until you click it,
`agents list` shows the new version with a note that Kimi Work still runs the older one.

There is no uninstall command: Kimi Work has none to run. In **Plugins**, the **Personal** tab, uninstall
**Open Artifacts**, then **Delete** it to take it off the list (the folder stays); `agents guide kimi` says the same.

## Where artifacts go

New artifacts go in the chat's working folder: `artifacts/<slug>`, owned by the chat's session (`kimi:<session id>`).
Kimi Work's hooks name that folder (their input's `cwd`); where Kimi Work puts a chat's working folder was not
measured. In a Git checkout the daemon adds `artifacts/.gitignore` when it makes that folder, so they stay out of
`git status` (delete the file to track them).

Kimi Work starts the plugin's MCP server in the plugin's folder; the server never takes that folder as the workspace.

To keep artifacts under your own Open Artifacts folder instead (`~/OpenArtifacts/<project>/<slug>`), run
`open-artifacts config set artifactsLocation home` in your terminal. See [Settings](../../docs/settings.md).

## What it adds

- `kimi.plugin.json`: the manifest, the only file of a plugin Kimi Work reads (it reads no `.claude-plugin/`,
  `.mcp.json` or `hooks/hooks.json`). It names:
  - the MCP server `open-artifacts`, with the `Artifact`, `ArtifactData` and `ArtifactComments` tools (stdio, through
    the local daemon). It runs `node ./scripts/open-artifacts.mjs mcp --harness kimi` in the plugin's folder; Kimi
    Work runs `node` with its own Node.js, and expands no `${…}` variables in a plugin's manifest;
  - the hooks `SessionStart`, `UserPromptSubmit` and `Stop`. Each is one shell command,
    `node scripts/open-artifacts.mjs hook <event> --harness kimi`: Kimi Work runs a plugin's hooks through the shell in
    the plugin's folder, so the path needs no variable;
  - `interface`: the name, the descriptions, a category and example prompts that Kimi Work's plugin pages show;
- `locales/zh-CN.json`: the same texts in Chinese;
- `SKILL.md`, `reference/`, `scripts/` and `vendor/`: the skill, carrying the daemon, at the plugin's root. The
  manifest names no `skills`, so Kimi Work takes the `SKILL.md` at the root as the plugin's only skill, and the type
  skills in `vendor/artifact-types/` are not loaded as skills of their own;
- `icon.png`: the icon. Kimi Work's Personal plugins read it from the plugin's root (256 KiB at most).

## Opening artifacts

`Artifact {action: "open", url}` gives Kimi Work's agent the page's link (the profile does not open the computer's
browser), and the agent can open it in Kimi Work's built-in browser. You can open the link in a browser too.

## Publish to a server

Kimi Work has no plugin settings, so the plugin has no `remote` setting. `~/.agents/open-artifacts/preset.json`
(`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`) works however Kimi Work was started, and
`open-artifacts remote add <name> <https://host>` links a server yourself. See
[the plugins README](../README.md#use-a-server-instead-of-this-computer).

## Send to agent

Comments and requests sent from the page reach the chat that made the artifact:

- with your next message (`UserPromptSubmit`);
- when the session starts (`SessionStart`, as added context);
- at the end of a turn, by keeping it going (`Stop`).

Not while the chat is idle: nothing can start a turn there (the profile says `wakesIdle: false`), and the page says
the chat gets them on its next turn.

The hooks answer in the `kimi` hook dialect: `hookSpecificOutput.additionalContext` for `SessionStart` and
`UserPromptSubmit`, as in Claude Code; on `Stop`, `hookSpecificOutput.permissionDecision: "deny"` with the messages
as `permissionDecisionReason` (Kimi Work does not read `decision: "block"`), which Kimi Work sends to the agent as a
message so the turn goes on. Kimi Work keeps a turn going once: it ignores what the `Stop` of the turn that went on
answers (its input says `stop_hook_active: true`), so that `Stop` takes no messages, and they wait for your next
message. The agent's last reply comes in the `Stop` input's `response_text`.

The hooks have the session (`session_id`) and its folder (`cwd`), and register the session with it. The agent's own
shell commands have `KIMI_CODE_SESSION_ID` (and `KIMI_CODE_WORKSPACE_ID`), so a command it runs is the session's.
Kimi Work gives MCP servers no session variable, so the daemon matches a tool call to the Kimi Work session registered
most recently. With two chats working at the same time, an artifact may be recorded as the other chat's, and its
comments go there. One chat at a time is reliable.

## Pages that ask a model

The plugin's profile has no `generate`, so a page that asks a model (`use("sample")`) is not offered Kimi's own model;
such a page offers the others found on this computer.

## What was checked

Pending a check in the running app. On 2026-12-08, with Kimi Work 3.2.31 on macOS:

- Its code (`daimon-bundle/app/daimon/dist/kimi-code-v2/kernel-bundle.mjs`) was read for what the sections above
  say: the manifest, the root skill, the MCP server's folder and Node.js, the hooks' folder, input and answers, and
  the session variables of the agent's shell commands.
- The built plugin passes the checks of Kimi Work's own plugin-builder skill (`validate_plugin.py`), with one warning:
  a plugin with hooks should be shown to the person before it is registered.
- The command line inside the app registered the built plugin in a scratch share folder (not Kimi Work's own):
  `"ok": true`, not installed, with the skill `open-artifacts`, the MCP server `open-artifacts` and the three hook
  events.
- On 2026-12-09, signed in to Kimi Work 3.2.31, `open-artifacts agents install kimi` registered the managed folder in
  Kimi Work's own Personal market (`daimon/plugin-market/personal/open-artifacts.json`: the skill, the MCP server, the
  three hook events, and the Chinese name and description from `locales/zh-CN.json`).

Still to check in the app (signed in):

1. **Open Artifacts** installs from **Plugins**, **Personal**, with +.
2. In a new chat, the skill is offered, and asking for a slide deck goes through the daemon: the MCP tools are there,
   and the artifact lands in the chat's working folder's `artifacts/`, owned by `kimi:<session id>`. Where that folder
   is, to note here.
3. The three hooks run: `SessionStart` registers the session; a comment sent from the page arrives with the next
   message; at the end of a turn, `Stop` keeps it going.
4. The agent opens `view_url` in Kimi Work's built-in browser.
5. `open-artifacts agents update kimi` with a newer Open Artifacts: **Personal** offers **Update**, and after it Kimi
   Work runs the new version.
