# Open Artifacts for GitHub Copilot

For the Copilot CLI and VS Code agent mode (the Copilot harness). Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as
folders of files that open in one local page where you view, edit and comment: `/open-artifacts slides …`,
`design …`, `whiteboard …`, `sheets …`, `data …`, `docs …`, `motion …` or `page …`.

## Install

With Node.js 22.18+ installed, download `open-artifacts-plugins.zip` from [GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases)
and extract it to a permanent location.

For Copilot CLI, register the extracted folder as a marketplace and install the plugin.

```bash
copilot plugin marketplace add "/path/to/open-artifacts-plugins"
copilot plugin install open-artifacts@open-artifacts
```

To try it in one CLI session, run `copilot --plugin-dir "/path/to/open-artifacts-plugins/copilot"`.

In VS Code, run **Chat: Install Plugin from Source** and select the extracted `copilot/` folder.

## Upgrade

Replace the extracted folder at the same path with the one from the new ZIP. Copilot CLI loads local marketplace
plugins from the folder, so start a new session or run `/restart` to load the new files.

If you originally registered a checkout's `dist/plugins` directory, remove the old registration, then follow the
installation steps to switch sources.

```bash
copilot plugin uninstall open-artifacts@open-artifacts
copilot plugin marketplace remove open-artifacts
```

In VS Code, rerun **Chat: Install Plugin from Source** with the updated `copilot/` folder and start a new chat.
If the installed plugin still points to a different folder, uninstall it in **Chat: Open Customizations** before
installing from the new path.

## Switching from `open-artifact`

Up to 0.22 the plugin was named `open-artifact`. It keeps working until you switch: its runtime keeps updating
itself, to the newest `@openartifactsai/cli` (see [Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)).
To switch in Copilot CLI, remove the old plugin and its catalog, then follow [Install](#install) with the new ZIP:

```bash
copilot plugin uninstall open-artifact@open-artifact
copilot plugin marketplace remove open-artifact
```

In VS Code, uninstall **Open Artifact** in **Chat: Open Customizations**, then install the new `copilot/` folder.

## Where artifacts go

New artifacts go in the folder Copilot works in: `artifacts/<slug>`. In a Git checkout the daemon adds
`artifacts/.gitignore` when it makes that folder, so they stay out of `git status` (delete the file to track them).

To keep them under your own Open Artifacts folder instead (`~/OpenArtifacts/<project>/<slug>`), run
`open-artifacts config set artifactsLocation home` in your terminal and start Copilot CLI with
`copilot --add-dir ~/OpenArtifacts`; without it, each write outside the working folder waits for your approval. See
[Settings](../../docs/settings.md).

## What it adds

- `.mcp.json`: the `Artifact`, `ArtifactData` and `ArtifactComments` tools (stdio, through the local daemon);
- `skills/open-artifacts/`: the skill, carrying the daemon;
- `hooks.json`: `sessionStart`, `userPromptTransformed` and `agentStop`.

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
