# Open Artifacts for GitHub Copilot

The plugin works with Copilot CLI and VS Code agent mode. The [GitHub Copilot desktop app](#github-copilot-desktop-app)
can also show previews in chat. Use `/open-artifacts slides …`, `design …`, `design-system …`, `whiteboard …`,
`sheets …`, `data …`, `docs …`, `motion …` or `page …`. Each artifact lives in a folder on disk and opens in a
local page where you can view, edit and comment.

## Install

Install the plugin that Open Artifacts carries, with one command or with Open Artifacts Desktop's
**Agent plugins** in the sidebar (**Install**). It is the same version as your command line or Desktop, and nothing is
downloaded:

```bash
open-artifacts agents install copilot
```

This is for GitHub Copilot CLI; it uses `copilot plugin marketplace add` and `copilot plugin install` for you, from a
folder it keeps in `<home>/agent-plugins/`. Then start a new session or run `/restart`. `open-artifacts agents list`
shows the installed version and whether it needs an update. Copilot in VS Code is not covered: install it from the
repository as below. Node.js 22.18+ must be installed.

Or install it from the plugin's repository with Copilot CLI's own commands. With Node.js 22.18+ installed, add the
[prebuilt plugin repository](https://github.com/openartifactsai/open-artifacts-copilot)
as a marketplace in Copilot CLI and install the plugin from it. Nothing is downloaded by hand:

```bash
copilot plugin marketplace add openartifactsai/open-artifacts-copilot
copilot plugin install open-artifacts@open-artifacts
```

In VS Code, run **Chat: Install Plugin from Source** from the Command Palette and enter
`https://github.com/openartifactsai/open-artifacts-copilot`: VS Code clones the repository and installs the plugin
([VS Code's guide](https://code.visualstudio.com/docs/copilot/customization/agent-plugins)). It takes a local folder too.

Without network access to GitHub, download `open-artifacts-copilot.zip` from [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases)
and extract it to a permanent location. Add that folder as the marketplace instead
(`copilot plugin marketplace add "/path/to/open-artifacts-copilot"`), or select its `copilot/` folder in VS Code. To
try the plugin in one CLI session, run `copilot --plugin-dir "/path/to/open-artifacts-copilot/copilot"`.

## VS Code local chat

In VS Code 1.151.0, local chat with MCP Apps enabled (`chat.mcp.apps.enabled`) can embed the live page when
the agent calls `ShowArtifact {url}`. You can open a slide deck or a Data dashboard directly in the conversation.

## GitHub Copilot desktop app

1. In **Customize → MCP**, check for the Open Artifacts server. The app picks up MCP servers configured for Copilot CLI
   or the repository. If the server is missing, add a custom **stdio** server named `open-artifacts` with command
   `open-artifacts` and arguments `mcp --harness copilot`. This requires the Open Artifacts CLI (`npm install -g @openartifactsai/cli`).
2. Check **Settings → Experimental → Sessions → MCP Apps**. [Copilot 1.8.0](https://github.com/github/app/releases/tag/v1.8.0)
   enables it by default. Restart the app if you change the [MCP Apps setting](https://docs.github.com/en/copilot/how-tos/github-copilot-app/customize-github-copilot-app#using-mcp-apps).
3. In a local session, try “Use Open Artifacts to make a three-slide deck, then call ShowArtifact to show it in chat.”

Copilot 1.8.0 blocks the local editor in an embedded frame. The agent calls `ShowArtifact {url}` for the same
read-only preview as [Codex Desktop](../codex/README.md#the-card-in-the-conversation). Changes show by themselves while
the card is on screen; **Refresh** takes a new picture now.

- **Pages** turn in chat with the buttons or arrow keys: slides, a design's artboards, whiteboard pages, spreadsheet and
  doc tabs, a film's scenes, or a long page by the screen. The browser opens at that one.
- **Data** lets you switch numeric columns in a bar chart. The preview uses up to the first 50 rows of a locally
  saved CSV, TSV, JSON file or shared table. It can show up to six datasets with six numeric columns each.
  The card checks the first 24 saved dataset declarations. Each file or the first 50 rows of a shared table
  must fit within 256 KiB. Open the full dashboard for its own charts, scripts, live queries and filters.

Choose **Open in browser** to edit or comment. This also works if local Chromium cannot render a preview image. Then
**Send comments** on the card asks Copilot to read them, or shows the message to copy if the app does not take it.
When called without an artifact URL, `ShowArtifact` offers to open the library in the browser.

## Upgrade

From Open Artifacts (Copilot CLI): `open-artifacts agents update copilot` (or **Update** in Desktop's
**Agent plugins** in the sidebar; `agents update --all` updates every app whose plugin is older), after you have updated
Open Artifacts, then a new session or `/restart`. `agents uninstall copilot` removes it. If the plugin was installed
from the repository, the ZIP or a checkout, Open Artifacts replaces it only after you agree: Desktop asks, and the
command needs `--replace`. If a plugin of your own came from the same marketplace, it stops there and shows Copilot's
refusal, which names that plugin.

From the repository, with Copilot CLI's own command:

```bash
copilot plugin update open-artifacts@open-artifacts
```

Start a new session or run `/restart` to load it. Copilot CLI also updates installed plugins when a session starts,
unless `COPILOT_AUTO_UPDATE` is `false`.

If you registered the extracted ZIP or a checkout's `dist/plugins` directory, remove that registration, then follow
[Install](#install) to switch to the repository:

```bash
copilot plugin marketplace remove open-artifacts --force
```

`--force` uninstalls the plugins that came from it too; without it, Copilot CLI refuses while one is installed or when
the folder is gone.

To stay on the ZIP, replace the extracted folder at the same path with the one from the new ZIP: Copilot CLI loads a
local marketplace's plugins from the folder.

In VS Code, run **Chat: Update Plugins** and start a new chat. For a plugin installed from a local folder, run
`git pull` in the cloned folder (or replace the extracted `copilot/` folder), rerun **Chat: Install Plugin from Source**
with it and start a new chat. If the installed plugin still points to a
different folder, uninstall it in **Chat: Open Customizations** before installing from the new path.

## Switching from `open-artifact`

Up to 0.22 the plugin was named `open-artifact`. It keeps working until you switch: its runtime keeps updating
itself, to the newest `@openartifactsai/cli` (see [Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)).
To switch in Copilot CLI, run `open-artifacts agents migrate copilot` (Desktop: **Migrate**), which removes the old
plugin and installs the new one. By hand, remove the old plugin and its catalog, then follow [Install](#install):

```bash
copilot plugin marketplace remove open-artifact --force
```

In VS Code, uninstall **Open Artifact** in **Chat: Open Customizations**, then install the new plugin as in [Install](#install).

## Where artifacts go

New artifacts go in the folder Copilot works in: `artifacts/<slug>`. In a Git checkout the daemon adds
`artifacts/.gitignore` when it makes that folder, so they stay out of `git status` (delete the file to track them).

To keep them under your own Open Artifacts folder instead (`~/OpenArtifacts/<project>/<slug>`), run
`open-artifacts config set artifactsLocation home` in your terminal and start Copilot CLI with
`copilot --add-dir ~/OpenArtifacts`; without it, each write outside the working folder waits for your approval. See
[Settings](../../docs/settings.md).

## What it adds

The plugin follows Agent Plugins 1.0.0. The files below are relative to the folder containing `plugin.json`.

- `mcp.json` provides `Artifact`, `ArtifactData` and `ArtifactComments` over stdio through the local daemon, in their
  [lean form](../README.md#when-a-session-gets-the-tools): with GPT models Copilot CLI sends every tool whole in each
  request. With Claude models it gives the model the tools' names alone until it looks for one, so there the skill's
  description is what says when to make an artifact.
  With MCP Apps enabled, the desktop app gives the model `ShowArtifact` and the card a read-only `ArtifactPreview` tool.
- `skills/open-artifacts/` contains the skill and the daemon. Its front matter has only the keys of the Agent Skills
  format: Copilot CLI leaves out a plugin's skill that has any other.
- `com.github.copilot/hooks/hooks.json` registers `sessionStart`, `userPromptTransformed` and `agentStop`.

## Pages that ask a model

A page can ask a model for text (`use("sample")`). The Copilot CLI can answer it with your own GitHub Copilot plan:
the page's consent dialog lists **GitHub Copilot**, "through its command line", with the line "Uses your GitHub
Copilot plan." Nothing is sent until you allow the page, and the Shell's AI models panel shows each artifact's calls.

- Each round runs `copilot -p` once, in an empty temporary folder, with every tool denied, no custom instructions and
  no built-in MCP servers (`generate` in `packages/daemon/harnesses/copilot.json`). The page's prompt never becomes a
  turn of your session.
- Every tier answers with the Copilot CLI's own default model. The answer streams. Text only, no images; a page's
  tools are described to the model in text.
- It is offered only when `copilot` is on `PATH` (or `OPEN_ARTIFACTS_COPILOT_BIN` names the program).
  `open-artifacts doctor --harness copilot` says whether Copilot can answer, and by which way.

This entry was checked against one captured run of `copilot`.

## Publish to a server

The Copilot CLI passes its environment to the plugin's MCP server, so `OPEN_ARTIFACTS_REMOTE` (and the other
`OPEN_ARTIFACTS_*` preset variables) set where `copilot` starts reach Open Artifacts. For VS Code, or an app started from
the Dock or Start menu, use `~/.agents/open-artifacts/preset.json`. See
[the plugins README](../README.md#use-a-server-instead-of-this-computer).

## Send to agent

Comments sent from the page reach Copilot with your next message (CLI), or, when they arrive while it works, by
keeping its turn going (`agentStop`, up to 8 times in a row). A session started or resumed with a prompt gets them
added to that prompt (`userPromptTransformed`), which Copilot keeps in the session's history; added context from
`sessionStart` is not kept across a resume, so `sessionStart` hands them over only when there is no prompt. Copilot
has no way to start a turn in an idle session from outside, so the page says the comment waits for your next
message. The cloud agent loads no plugins.
