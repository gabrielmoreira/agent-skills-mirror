# Open Artifacts for Devin

For local Devin: the Devin CLI (`devin`) and the Devin Local agent in Devin Desktop. Slide decks, design canvases,
whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as folders of files that open in
one local page where you view, edit and comment: `/open-artifacts slides …`, `design …`, `whiteboard …`, `sheets …`,
`data …`, `docs …`, `motion …` or `page …`. Needs Node.js 22.18+.

## Install

`open-artifacts agents install devin` (Desktop: **Install**) installs the plugin this Open Artifacts carries, signed in
to Devin (`devin auth login` first; signed out it stops and says so): it assembles the plugin in
`<home>/agent-plugins/devin/` (nothing is downloaded) and runs `devin plugins install --local -y <that folder>` (`-y`
answers Devin's trust question: the install is your click). After Open Artifacts is updated, `agents update devin`
(Desktop: **Update**) replaces that folder, which Devin reads. `agents uninstall devin` runs `devin plugins remove
open-artifacts --local -y` and removes the folder. Then start a new session.

`open-artifacts agents list` shows whether Devin is on this computer (Desktop: **Agent plugins** in the sidebar). Whether
it has the plugin cannot be read from Devin's files: the list shows it as `agents install` left it (its record in
`<home>/agent-plugins/installs.json`, with a note that says so), and otherwise not at all, so check in Devin. To do it
yourself, the steps are below (`open-artifacts agents guide devin`, Desktop: **Steps**).

Signed in to Devin (`devin auth login`), install the plugin from its
[prebuilt repository](https://github.com/openartifactsai/open-artifacts-devin). Nothing is downloaded by hand:

```bash
devin plugins install openartifactsai/open-artifacts-devin
```

Devin lists what the plugin adds (the skill, the MCP server and the hooks) and asks you to trust it. It is added to
your personal plugins and loads in new sessions of the Devin CLI and of Devin Desktop's local agent; with `--local`
it is installed on this computer only. `devin plugins list` shows it as `open-artifacts`; `/hooks` in a session lists
its hooks.

The steps `open-artifacts agents guide devin` prints use a local folder instead of the repository, for a computer that
cannot reach GitHub or to install the plugin that this Open Artifacts carries. `open-artifacts agents prepare devin`
(Desktop: **Prepare the Folder**) assembles that folder in `<home>/agent-plugins/devin/` from the plugin Open Artifacts
carries (nothing is downloaded), and the last step is `devin plugins install --local <that folder>`.

Without network access to GitHub and without Open Artifacts, download `open-artifacts-devin.zip` from [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases),
extract it to a permanent location and install its `devin/` folder:
`devin plugins install --local "/path/to/open-artifacts-devin/devin"`. A plugin from a local folder installs only
with `--local`, and is linked to that folder.

## Upgrade

```bash
devin plugins update open-artifacts
```

Then start a new session. An install from a local folder reads the folder it was linked to: for the one `agents install`
made, run `open-artifacts agents update devin` after updating Open Artifacts; for the steps by hand, run
`open-artifacts agents prepare devin` again (Desktop: **Prepare the Folder**) to bring the prepared
folder up to date, or replace the extracted folder at the same path with the one from the new ZIP. To move from the ZIP to the repository, run
`devin plugins remove open-artifacts --local`, then follow [Install](#install).

## Switching from `open-artifact`

Up to 0.22 the plugin was named `open-artifact`. It keeps working until you switch: its runtime keeps updating
itself, to the newest `@openartifactsai/cli` (see [Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)).
To switch, remove the old plugin, then install `open-artifacts` as in [Install](#install):

```bash
devin plugins remove open-artifact --local
```

## Where artifacts go

New artifacts go in the folder Devin works in: `artifacts/<slug>`. In a Git checkout the daemon adds
`artifacts/.gitignore` when it makes that folder, so they stay out of `git status` (delete the file to track them).

Devin starts the plugin's MCP server in the plugin's own folder, so the daemon takes the session's folder from its
hooks, which Devin runs with `DEVIN_PROJECT_DIR` set to the project's root.

To keep artifacts under your own Open Artifacts folder instead (`~/OpenArtifacts/<project>/<slug>`), run
`open-artifacts config set artifactsLocation home` in your terminal. Whether Devin lets its agent write outside the
working folder was not measured. See [Settings](../../docs/settings.md).

## What it adds

- `plugin.json`: the manifest, in the root `plugin.json` layout ([Agent Plugins](https://github.com/agentplugins/agent-plugins-spec)),
  where Devin expands `${PLUGIN_ROOT}` in the MCP server's arguments. `platforms: ["local"]`: a cloud Devin session
  runs on a machine of its own, where a page on `127.0.0.1` is out of your reach, so the plugin loads only in the CLI
  and Devin Desktop;
- `.mcp.json`: the `Artifact`, `ArtifactData` and `ArtifactComments` tools (stdio, through the local daemon);
- `skills/open-artifacts/`: the skill, carrying the daemon (`/open-artifacts:open-artifacts` in Devin);
- `hooks.json`: `SessionStart`, `UserPromptSubmit` and `Stop`.

## Opening artifacts

In Devin Desktop the agent opens a page in the app's own **Browser** tab, which shows `127.0.0.1` pages, when it may
use it. In the CLI, or when it cannot, it opens the page in your computer's browser (`Artifact {action: "open", url}`)
and gives you the link.

## Publish to a server

The plugin has no setting for it, and Devin's documentation does not say whether a plugin's MCP server gets the
environment `devin` starts in. Put the site in `~/.agents/open-artifacts/preset.json`
(`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`), or link one yourself with
`open-artifacts remote add <name> <https://host>`. See [the plugins README](../README.md#use-a-server-instead-of-this-computer).

## Send to agent

Comments sent from the page reach Devin at session start, with your next message, or, when they arrive while it
works, by keeping its turn going (`Stop` with `decision: "block"`). The hooks answer in
Devin's format, which is Claude Code's: `hookSpecificOutput.additionalContext`, and `decision: "block"` on `Stop`.
Devin has no documented way to start a turn in an idle local session from outside, so the page says the comment waits
for your next message.

## Pages that ask a model

The plugin's profile has no `generate`, so a page that asks a model (`use("sample")`) is not offered Devin's own
model. `devin -p` prints one answer, but how to run it with no tools at all is not documented.

## What was checked

Read from Devin's plugin, hook and MCP documentation (Devin CLI 3000.16). Not run in Devin itself: the built
`dist/plugins/devin` was driven the way the documentation says Devin drives it. The MCP server was started in the plugin's
folder with `${PLUGIN_ROOT}` expanded and `PLUGIN_ROOT` set. The hook commands were run through `sh` with Devin's
stdin (`hook_event_name`, `session_id`) and `DEVIN_PROJECT_DIR`. The session was registered with the project's
folder, a whiteboard made through the tools landed in `<project>/artifacts/`, owned by `devin:<session>`, and
messages that waited came back as added context and as `Stop`'s reason. Not checked: Windows (the shell Devin runs a
hook command in there), and Devin Desktop running several sessions from one background process, where the daemon
needs a conversation ID or a unique match to route comments.
