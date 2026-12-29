# Open Artifacts for Cursor

Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as folders of files that open in one local page where you view, edit
and comment. Type `/open-artifacts slides …`, `design …`, `whiteboard …`, `sheets …`, `data …`, `docs …`, `motion …` or `page …` in the agent chat.

## Install

Install the plugin that Open Artifacts carries, with one command or with Open Artifacts Desktop's
**Agent plugins** in the sidebar (**Install**). It is the same version as your command line or Desktop, and nothing is
downloaded:

```bash
open-artifacts agents install cursor
```

It copies the plugin folder to `~/.cursor/plugins/local/open-artifacts` itself (no Cursor command is run). Then run
**Developer: Reload Window**. `open-artifacts agents list` shows the installed version and whether it needs an update.
Node.js 22.18+ must be installed.

Or clone the plugin's repository into Cursor's local plugins. With Node.js 22.18+ and Git installed, clone the
[prebuilt plugin repository](https://github.com/openartifactsai/open-artifacts-cursor) there. Nothing is downloaded by
hand:

```bash
mkdir -p ~/.cursor/plugins/local
git clone --depth 1 https://github.com/openartifactsai/open-artifacts-cursor ~/.cursor/plugins/local/open-artifacts
```

Run **Developer: Reload Window**. The repository's root is the plugin (`.cursor-plugin/plugin.json`); Cursor's own
import of a Git repository (a team marketplace, for one) was not checked with it.

Without Git, download `open-artifacts-cursor.zip` from [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases),
extract it and copy its `cursor/` folder to `~/.cursor/plugins/local/open-artifacts`. The extracted bundle also
includes the Cursor team marketplace catalog at `.cursor-plugin/marketplace.json`.

## Grok Build 3.35.4

In the Agents Window, `ShowArtifact` shows only the tool call. Open the `view_url` link in a browser to use the artifact.

For the live editor in chat, press **Cmd+Shift+N** on macOS (**Open IDE**) and open the same project in the
classic editor. Enable Open Artifacts under **Customize → MCPs**, then start a new chat and ask the agent to
call `ShowArtifact {url}`. You can turn pages in Slides and use the dashboard controls in Data directly in chat.

## Upgrade

From Open Artifacts: `open-artifacts agents update cursor` (or **Update** in Desktop's **Agent plugins** in the sidebar;
`agents update --all` updates every app whose plugin is older), after you have updated Open Artifacts, then
**Developer: Reload Window**. `agents uninstall cursor` removes the folder. A folder that came from the repository, the
ZIP or a copy by hand is replaced only after you agree: Desktop asks, and the command needs `--replace`. A link is never
changed.

From the repository, with Git:

```bash
git -C ~/.cursor/plugins/local/open-artifacts pull
```

Run **Developer: Reload Window**. A folder copied from the ZIP is not a clone: replace the entire
`~/.cursor/plugins/local/open-artifacts` folder with the `cursor/` folder from the new ZIP, or with a clone as in
[Install](#install), retaining the installed folder name `open-artifacts`.

## Switching from `open-artifact`

Up to 0.22 the plugin was named `open-artifact`. It keeps working until you switch: its runtime keeps updating
itself, to the newest `@openartifactsai/cli` (see [Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)).
To switch, run `open-artifacts agents migrate cursor` (Desktop: **Migrate**), which installs the new folder and
removes the old one. By hand, delete the old folder, then clone the new one as in [Install](#install) and run
**Developer: Reload Window**:

```bash
rm -rf ~/.cursor/plugins/local/open-artifact
```

## Where artifacts go

New artifacts go in the folder Cursor works in: `artifacts/<slug>`. In a Git checkout the daemon adds
`artifacts/.gitignore` when it makes that folder, so they stay out of `git status` (delete the file to track them).

`open-artifacts config set artifactsLocation home` moves them under your own Open Artifacts folder
(`~/OpenArtifacts/<project>/<slug>`), but `cursor-agent` refuses writes outside the working folder unless it runs with
`--force` (`--add-dir` does not lift it), so the workspace is the place that works. See
[Settings](../../docs/settings.md).

## What it adds

- `mcp.json`: the `Artifact`, `ArtifactData` and `ArtifactComments` tools (stdio, through the local daemon);
- `skills/open-artifacts/`: the skill, carrying the daemon;
- `hooks/hooks.json`: `sessionStart`, `postToolUse` and `stop`.

## Pages that ask a model

A page can ask a model for text (`use("sample")`). The Cursor CLI can answer it with your own Cursor plan: the page's
consent dialog lists **Cursor**, "through its command line", with the line "Uses your Cursor plan. While it writes,
Cursor's command line can still read files on this computer, and text in the page could steer it to." Nothing is sent
until you allow the page, and the Shell's AI models panel shows each artifact's calls.

- Each round runs `cursor-agent -p --mode ask` once, in an empty temporary folder (`generate` in
  `packages/daemon/harnesses/cursor.json`). Its arguments make it read-only but cannot take its tools away, hence the
  notice. The page's prompt never becomes a turn of your session.
- Every tier answers with the Cursor CLI's own default model. The answer streams. Text only, no images; a page's tools
  are described to the model in text.
- It is offered only when `cursor-agent` is on `PATH` or in `~/.local/bin` (or `OPEN_ARTIFACTS_CURSOR_BIN` names the
  program). `open-artifacts doctor --harness cursor` says whether Cursor can answer, and by which way.

This entry was checked against one captured run of `cursor-agent`.

## Publish to a server

A team admin can set the plugin's **Open Artifacts server** variable (`OPEN_ARTIFACTS_SERVER`) in the Cursor dashboard.
Otherwise `mcp.json` forwards `OPEN_ARTIFACTS_REMOTE`, `OPEN_ARTIFACTS_REMOTE_NAME`, `OPEN_ARTIFACTS_REMOTE_TOKEN`,
`OPEN_ARTIFACTS_PUBLISH` and `OPEN_ARTIFACTS_REMOTE_INSECURE_HTTP` from the environment Cursor starts in (Cursor passes
no other variables to MCP servers; [`OPEN_ARTIFACTS_PLUGIN`](../README.md#off-in-one-session) is forwarded too), and `~/.agents/open-artifacts/preset.json` works however Cursor was started. See
[the plugins README](../README.md#use-a-server-instead-of-this-computer).

## Send to agent

Comments sent from the page reach the agent at the start of a chat, after any tool call it makes (as added context,
which also ties a resumed chat's Open Artifacts calls to it), or at the end of its turn as a follow-up message (up to 10
in a row). Cursor's hooks cannot add them to the message you send, so while the agent is idle they arrive during or
at the end of its next turn; say "check the comments" to have them read at once. Cursor offers no way to start a turn in an idle chat from outside
(nothing like `codex queue`), so the daemon cannot wake it. The page says so: a comment sent while Cursor idles reads "Cursor isn’t
listening now" and asks you to send its chat a message, or to hand the artifact to another session (the profile's
`wakesIdle: false`; Copilot and ChatGPT read the same).

The Cursor CLI (`cursor-agent -p`) runs the plugin's `sessionStart` (for a new chat, not on `--resume`) and
`postToolUse` hooks, but not `stop`: there, comments come with the next tool call, in tool results, and through `wait`.

Cursor's auto-review (Smart Mode) may stop an `ArtifactComments` reply it takes for a write to an outside service. The
tools say they work only on this computer's artifact folders (`openWorldHint: false`); if a reply is still stopped,
approve it on the card Cursor shows, or tell the agent to reply in the thread.
