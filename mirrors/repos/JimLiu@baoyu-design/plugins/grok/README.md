# Open Artifacts for Grok Build

For xAI's Grok Build (the `grok` command line and its terminal UI). Slide decks, design canvases, whiteboards,
spreadsheets, data dashboards, docs, animated films and design systems as folders of files that open in one local page
where you view, edit and comment: `/open-artifacts slides …`, `design …`, `whiteboard …`, `sheets …`, `data …`,
`docs …`, `motion …` or `page …`. Needs Node.js 22.18+.

## Install

One command, or Open Artifacts Desktop's **Agent plugins** in the sidebar (**Install**), installs the plugin that
Open Artifacts carries (the same version as your command line or Desktop; nothing is downloaded):

```bash
open-artifacts agents install grok
```

It runs `grok plugin install … --trust` for you on a folder it keeps in `<home>/agent-plugins/`. Then start a new
`grok` session. `open-artifacts agents list` shows the installed version and whether it needs an update. Node.js
22.18+ must be installed.

By hand:

Install it from the [prebuilt Grok plugin repository](https://github.com/openartifactsai/open-artifacts-grok):

```bash
grok plugin install openartifactsai/open-artifacts-grok --trust
```

Without network access to GitHub, download `open-artifacts-grok.zip` from
[GitHub Releases](https://github.com/openartifactsai/open-artifacts/releases), extract it, and install the `grok/` folder:

```bash
grok plugin install "/path/to/open-artifacts-grok/grok" --trust
```

`--trust` lets the plugin's hooks and MCP server run; without it Grok asks first. Start a new `grok` session to load
it. `grok inspect` lists the `open-artifacts` skill, its three hooks and its MCP server.

If Grok already loads the Claude Code plugin of the same name (Grok reads Claude Code's plugins too), this one takes
its place in Grok: it names the `grok` harness, so sessions show as Grok Build and comments are sent the way Grok reads
them.

## Upgrade

`open-artifacts agents update grok` (or **Update** in Desktop's **Agent plugins** in the sidebar; `agents update --all`
updates every app whose plugin is older), then a new session. `agents uninstall grok` removes it. If the plugin came
from another source (the repository above, a folder), the command asks for `--replace`.

By hand:

```bash
grok plugin update open-artifacts
```

or run the install command again. Start a new session afterwards.

## Switching from `open-artifact`

Up to 0.22 the plugin was named `open-artifact`. It keeps working until you switch: its runtime keeps updating
itself, to the newest `@openartifactsai/cli` (see [Switching from the `open-artifact` plugin](../README.md#switching-from-the-open-artifact-plugin)).
To switch, run `open-artifacts agents migrate grok` (Desktop: **Migrate**), which removes the old plugin and installs
the new one. By hand, remove the old plugin, then install `open-artifacts` as in [Install](#install):

```bash
grok plugin uninstall open-artifact
```

## Where artifacts go

New artifacts go in the folder Grok works in: `artifacts/<slug>`. In a Git checkout the daemon adds
`artifacts/.gitignore` when it makes that folder, so they stay out of `git status` (delete the file to track them).

`open-artifacts config set artifactsLocation home` keeps them under your own Open Artifacts folder instead
(`~/OpenArtifacts/<project>/<slug>`). Whether Grok lets its agent write there without asking was not measured; when it
does not, the agent sends the files through the daemon. See [Settings](../../docs/settings.md).

## What it adds

- `.grok-plugin/plugin.json`: the manifest;
- `.mcp.json`: the `Artifact`, `ArtifactData`, `ArtifactComments` and `ShowArtifact` tools (stdio, through the local
  daemon);
- `skills/open-artifacts/`: the skill, carrying the daemon;
- `hooks/hooks.json`: `SessionStart`, `PostToolUse` and `Stop`.

Grok looks for skills in nested folders too, so besides `open-artifacts` it lists each type's own skill that the
plugin carries (`slides`, `docs`, `whiteboard`, … from `skills/open-artifacts/vendor/artifact-types/`; a name another
skill holds shows as `open-artifacts:<name>`). Each of them makes and changes its type through the same tools, so
either way in works; `/open-artifacts <type or template> …` stays the one to type. A plugin's manifest cannot narrow this: a path
to the one `SKILL.md` loads no skill at all.

## Pictures

Grok Build makes pictures with an image tool of its own, included with the app (its profile's
[`agentMedia`](../../docs/spec/profile.md#agentmedia)). So an artifact's instructions tell its agent to use that first,
at no extra cost to you, and store the file with `upload` (`provenance: {kind: "image", app: true}`); an image source
set up in Settings → Models makes what the app's tool cannot (reference pictures, a transparent background), or every
picture when you choose **Always this source** there
([Media](../../docs/settings.md#media-sound-pictures-and-video)).

## Opening artifacts

Grok Build has no page view of its own, so an artifact opens in your computer's browser
(`Artifact {action: "open", url}`), and the agent gives you its link.

## Publish to a server

Grok starts an MCP server with only the variables its `.mcp.json` names, so the plugin passes on
`OPEN_ARTIFACTS_REMOTE`, `OPEN_ARTIFACTS_REMOTE_NAME`, `OPEN_ARTIFACTS_REMOTE_TOKEN`, `OPEN_ARTIFACTS_PUBLISH` and
`OPEN_ARTIFACTS_REMOTE_INSECURE_HTTP` from the environment `grok` starts in, and
[`OPEN_ARTIFACTS_PLUGIN`](../README.md#off-in-one-session), which turns the plugin off there. `~/.agents/open-artifacts/preset.json` works
however Grok was started, and `open-artifacts remote add <name> <https://host>` links a server yourself. See
[the plugins README](../README.md#use-a-server-instead-of-this-computer).

## Send to agent

Comments sent from the page reach the agent after any tool call it makes (`PostToolUse`, as added context), or, when
they arrive as it finishes, by keeping its turn going (`Stop` with `decision: "block"`; Grok allows a few in a row).
Grok shows the model nothing a `SessionStart` or `UserPromptSubmit` hook prints, so `SessionStart` only ties the session
to its folder, and a comment sent while the agent is idle waits for its next turn; say "check the comments" to have it
read at once. Grok offers no way to start a turn in an idle session from outside, so the daemon cannot wake it, and the
page says so (the profile's `wakesIdle: false`).

## Pages that ask a model

Grok is not yet among the apps a page can ask for text (`use("sample")`); such a page offers the others found on this
computer.

## Grok Bot and the Agents Window

This plugin is only for Grok Build on your own computer. Grok Bot, whose Bots work on a cloud computer, has
[its own plugin](../grok-bot/README.md). Grok Build's desktop Agents Window was not checked: it reads Cursor's plugin format
(`.cursor-plugin/`), which this folder does not carry.

## What was checked

Grok Build 2.0.9 on macOS, through `grok` and `grok -p`: the plugin installs and validates
(`grok plugin validate`), loads its skill, hooks and MCP server, makes an artifact owned by the Grok session, receives a
comment through `PostToolUse` after a resumed session's tool call, and continues a turn with a comment through `Stop`.
Windows was not checked.
