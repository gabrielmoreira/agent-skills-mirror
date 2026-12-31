# Open Artifacts for Codex and ChatGPT desktop

Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as folders of files that open in one local page where you view, edit
and comment. Ask for `/open-artifacts slides …`, `design …`, `whiteboard …`, `sheets …`, `data …`, `docs …`, `motion …` or `page …` (the skill is `open-artifacts:open-artifacts`).

## Install

Install the plugin that Open Artifacts carries, with one command or with Open Artifacts Desktop's
**Agent plugins** in the sidebar (**Install**). It is the same version as your command line or Desktop, and nothing is
downloaded:

```bash
open-artifacts agents install codex
```

This works for the Codex CLI and for the `codex` inside the ChatGPT desktop app. It uses `codex plugin marketplace
add` and `codex plugin add` for you, from a folder it keeps in `<home>/agent-plugins/`. Then restart Codex and approve
the plugin's hooks in `/hooks`. `open-artifacts agents list` shows the installed version and whether it needs an
update. Node.js 22.18+ must be installed.

Or install it from the plugin's repository with the [Codex CLI](https://developers.openai.com/codex/cli/). With
Node.js 22.18+ installed, add the [prebuilt plugin repository](https://github.com/openartifactsai/open-artifacts-codex)
as a marketplace. Nothing is downloaded by hand:

```bash
codex plugin marketplace add openartifactsai/open-artifacts-codex
```

Then install **Open Artifacts** from `/plugins` in the Codex CLI or the Plugins tab of the Codex or ChatGPT desktop app
(or `codex plugin add open-artifacts@open-artifacts`), and start a new session. Codex runs plugin hooks only once you
approve them in `/hooks` (again after each update); the tools work before that. Codex CLI 0.174 and earlier skip the
hooks of a plugin in this format (`/hooks` lists none to approve), and 0.176 runs them; until then comments reach an
idle thread through `codex queue` (see [Send to agent](#send-to-agent)).

Without network access to GitHub, download `open-artifacts-codex.zip` from [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases),
extract it to a permanent location and register that folder instead:
`codex plugin marketplace add "/path/to/open-artifacts-codex"`.

## Upgrade

From Open Artifacts: `open-artifacts agents update codex` (or **Update** in Desktop's **Agent plugins** in the sidebar;
`agents update --all` updates every app whose plugin is older), after you have updated Open Artifacts, then restart
Codex and approve the hooks in `/hooks` again: Codex asks after every update. `agents uninstall codex` removes it. If
the plugin was installed from the repository, the ZIP or a checkout, Open Artifacts replaces it only after you agree:
Desktop asks, and the command needs `--replace`.

From the repository, with Codex's own command:

```bash
codex plugin marketplace upgrade open-artifacts
```

This fetches the newest release and updates the installed plugin. Restart the desktop app to refresh the plugin, and
start a new session.

If you registered the extracted ZIP or a checkout's `dist/plugins` directory, run
`codex plugin marketplace remove open-artifacts` once, then follow [Install](#install) to switch to the repository.
To stay on the ZIP, replace the extracted folder at the same path with the one from the new ZIP and run
`codex plugin add open-artifacts@open-artifacts` again.

## Switching from `open-artifact`

Up to 0.22 the plugin was named `open-artifact`. It keeps working until you switch: its runtime keeps updating
itself, to the newest `@openartifactsai/cli` (see [Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)).
To switch, run `open-artifacts agents migrate codex` (Desktop: **Migrate**), which removes the old plugin and installs
the new one. By hand, remove the old plugin and its catalog (or uninstall **Open Artifact** in `/plugins` or the
Plugins tab), then follow [Install](#install):

```bash
codex plugin remove open-artifact@open-artifact
codex plugin marketplace remove open-artifact
```

## Where artifacts go

New artifacts go under the thread's folder (`artifacts/<slug>`). In a Git checkout the daemon adds
`artifacts/.gitignore` when it makes that folder, so they stay out of `git status`. Codex starts the MCP server in the
plugin's own folder, so the daemon looks the thread's folder up: from its hook, or from the thread's rollout file in
`~/.codex/sessions` (`$CODEX_HOME`).

To keep them under your own Open Artifacts folder instead (`~/OpenArtifacts/<project>/<slug>`), run
`open-artifacts config set artifactsLocation home` and let Codex write there: `codex --add-dir ~/OpenArtifacts`, or
`sandbox_workspace_write.writable_roots = ["/Users/you/OpenArtifacts"]` in `config.toml` (without it, `workspace-write`
refuses the write). See [Settings](../../docs/settings.md).

## What it adds

- `mcp.json`: the `Artifact`, `ArtifactData` and `ArtifactComments` tools (stdio, through the local daemon). What the
  tools say about themselves is short ([as in every plugin](../README.md#when-a-session-gets-the-tools)): Codex cuts a
  longer description and leaves out what a longer list of arguments says about each one, so `OPEN_ARTIFACTS_LOADING=always`
  changes nothing here. Codex cuts a plugin's instructions too, so they begin with a still shorter text: the main rules, the current permission and the installed types;
- `skills/open-artifacts/`: the skill, carrying the daemon. It says how to begin; the tools say the rest as it is needed
  ([in steps](../README.md#when-a-session-gets-the-tools)). Its description, which is in every request, is short;
- `hooks/hooks.json`: SessionStart, UserPromptSubmit and Stop. Codex gives its model `/open-artifacts …` as you typed it;
  UserPromptSubmit adds that it asks for an artifact, and with which call to begin.

On Windows, all three hooks use `commandWindows`. Node reads `PLUGIN_ROOT` directly from the environment, so the
same command works in PowerShell and `cmd.exe`, even when the plugin path contains spaces. Codex sets this variable
for you.

## Pictures

Codex makes pictures with an image tool of its own, included with the app (its profile's
[`agentMedia`](../../docs/spec/profile.md#agentmedia)). So an artifact's instructions tell its agent to use that first,
at no extra cost to you, and store the file with `upload` (`provenance: {kind: "image", app: true}`); an image source
set up in Settings → Models makes what the app's tool cannot (reference pictures, a transparent background), or every
picture when you choose **Always this source** there
([Media](../../docs/settings.md#media-sound-pictures-and-video)).

## Pages that ask a model

A page can ask a model for text (`use("sample")`). The Codex CLI can answer it with your own Codex plan: the page's
consent dialog lists **Codex**, "through its command line", with the line "Uses your Codex plan. While it writes,
Codex's command line can still read files on this computer, and text in the page could steer it to." Nothing is sent
until you allow the page, and the Shell's AI models panel shows each artifact's calls.

- Each round runs `codex exec --sandbox read-only --ephemeral` once, in an empty temporary folder, without your Codex
  config or rules (`generate` in `packages/daemon/harnesses/codex.json`). Its arguments make it read-only but cannot
  take its tools away, hence the notice. The page's prompt never becomes a turn of your session.
- Every tier answers with Codex's own default model. The answer arrives whole, not as it is written. Text only, no
  images; a page's tools are described to the model in text.
- It is offered only when `codex` is on `PATH`, or the copy inside the ChatGPT desktop app is installed (or
  `OPEN_ARTIFACTS_CODEX_BIN` names the program). `open-artifacts doctor --harness codex` says whether Codex can answer,
  and by which way.

This entry was checked against one captured run of `codex`.

## Agent permissions and other devices

The Open Artifacts daemon supplies the current local permissions in the plugin instructions. Choose **Settings →
Access & limits → Agent permissions** in your library. **Protected** is the default. **Allow sharing** lets Codex
handle artifact links and publication on request. **Full access** adds administrative CLI operations, including
installing executable code. These [permissions](../../docs/settings.md#agent-permissions) apply to all connected
agent apps and are independent of Codex's own sandbox. Start a new thread if older instructions are still shown.

To reach this library in your own browser on a private network, [enable HTTPS](../../docs/settings.md#open-your-library-over-https)
in the daemon. The plugin keeps using the local connection.

## Publish to a server

Codex gives a plugin's MCP server only a few variables of its own (`HOME`, `PATH`, `USER`, …), so `OPEN_ARTIFACTS_*`
variables in your shell do not reach Open Artifacts. Put them in `~/.agents/open-artifacts/preset.json` instead
(`{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com" }`), or link a site yourself with
`open-artifacts remote add <name> <https://host>`. See [the plugins README](../README.md#use-a-server-instead-of-this-computer).

## Send to agent

Comments sent from the page reach the thread that made the artifact at session start, with your next message, or,
when they arrive while Codex works, by keeping its turn going (the Stop hook). Without the hooks they come with the
thread's next Open Artifacts tool call. While the thread is idle, the daemon queues a short message for it with
`codex queue --thread <id> --message …` (the `codex` the ChatGPT app carries, else the one on the `PATH`;
`$OPEN_ARTIFACTS_CODEX_BIN` names another). The desktop app runs a queued message as soon as the thread is idle (tried
with a thread open in the ChatGPT app), which starts a turn that handles the comments. A thread run only from the
command line (`codex exec`) gets it the next time it is resumed.

While the thread works on the artifact, the Shell's bar, the Ask pane and the comment thread name it by its title in
Codex (`session_index.jsonl`), with the model and reasoning effort of its latest turn (its rollout file), to you on
this computer only. When the Codex desktop app is installed on this computer, the artifact's page also offers **Open
session in Codex** (`codex://threads/<id>`) to jump straight to that thread.

## The card in the conversation

In Codex Desktop with MCP Apps, ask “Use Open Artifacts to make a three-slide deck and show it in chat.”
After creating or updating an artifact, the agent calls `ShowArtifact {url}` by default for a read-only preview.
It also opens `view_url` in the built-in browser when available and includes the link in its reply.

- Changes show by themselves while the card is on screen; **Refresh** takes a new picture now. Only the card calls the
  read-only `ArtifactPreview` tool.
- Use the buttons or arrow keys to turn pages: slides, a design's artboards, whiteboard pages, spreadsheet and doc tabs,
  a film's scenes, or a long page by the screen. **Open in browser** takes you to the current one.
- In **Data**, switch between saved datasets and numeric columns, then select a bar to see its value.
  The chart shows up to the first 50 rows from a local CSV, TSV or JSON file or a shared table.
  Open the full dashboard for its own charts, scripts, live queries and filters.

Choose **Open in browser** to edit or comment, even if local Chromium cannot render an image. Then **Send comments** on
the card asks Codex to read them; if there are none, the button says **No comments yet**, and if Codex does not take the
message, the card shows it to copy. The card's button opens your default browser: the app does not open this computer's
addresses from a card, so Open Artifacts does. If nothing opens, copy the address from the card. Links in the
conversation follow Codex's *Local URL open destination* setting.
With no `url`, `ShowArtifact` offers to open the library. CLI sessions without MCP Apps use the page link.
