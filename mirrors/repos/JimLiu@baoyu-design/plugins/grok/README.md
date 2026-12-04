# Open Artifact for Grok Build

For xAI's Grok Build (the `grok` command line and its terminal UI). Slide decks, design canvases, whiteboards,
spreadsheets, data dashboards, docs, animated films and design systems as folders of files that open in one local page
where you view, edit and comment: `/open-artifact slides …`, `design …`, `whiteboard …`, `sheets …`, `data …`,
`docs …`, `motion …` or `page …`. Needs Node.js 22.18+.

## Install

Install it from the [prebuilt Grok plugin repository](https://github.com/JimLiu/open-artifact-grok):

```bash
grok plugin install JimLiu/open-artifact-grok --trust
```

Without network access to GitHub, download `open-artifact-plugins.zip` from
[GitHub Releases](https://github.com/JimLiu/open-artifact/releases), extract it, and install the `grok/` folder:

```bash
grok plugin install "/path/to/open-artifact-plugins/grok" --trust
```

`--trust` lets the plugin's hooks and MCP server run; without it Grok asks first. Start a new `grok` session to load
it. `grok inspect` lists the `open-artifact` skill, its three hooks and its MCP server.

If Grok already loads the Claude Code plugin of the same name (Grok reads Claude Code's plugins too), this one takes
its place in Grok: it names the `grok` harness, so sessions show as Grok Build and comments are sent the way Grok reads
them.

## Upgrade

```bash
grok plugin update open-artifact
```

or run the install command again. Start a new session afterwards.

## Where artifacts go

New artifacts go in the folder Grok works in: `artifacts/<slug>`. In a Git checkout the daemon adds
`artifacts/.gitignore` when it makes that folder, so they stay out of `git status` (delete the file to track them).

`open-artifact config set artifactsLocation home` keeps them under your own Open Artifact folder instead
(`~/OpenArtifact/<project>/<slug>`). Whether Grok lets its agent write there without asking was not measured; when it
does not, the agent sends the files through the daemon. See [Settings](../../docs/settings.md).

## What it adds

- `.grok-plugin/plugin.json`: the manifest;
- `.mcp.json`: the `Artifact`, `ArtifactData`, `ArtifactComments` and `ShowArtifact` tools (stdio, through the local
  daemon);
- `skills/open-artifact/`: the skill, carrying the daemon;
- `hooks/hooks.json`: `SessionStart`, `PostToolUse` and `Stop`.

Grok looks for skills in nested folders too, so besides `open-artifact` it lists each type's own skill that the
plugin carries (`slides`, `docs`, `whiteboard`, … from `skills/open-artifact/vendor/artifact-types/`; a name another
skill holds shows as `open-artifact:<name>`). Each of them makes and changes its type through the same tools, so
either way in works; `/open-artifact <type> …` stays the one to type. A plugin's manifest cannot narrow this: a path
to the one `SKILL.md` loads no skill at all.

## Opening artifacts

Grok Build has no page view of its own, so an artifact opens in your computer's browser
(`Artifact {action: "open", url}`), and the agent gives you its link.

## Publish to a server

Grok starts an MCP server with only the variables its `.mcp.json` names, so the plugin passes on
`OPEN_ARTIFACT_REMOTE`, `OPEN_ARTIFACT_REMOTE_NAME`, `OPEN_ARTIFACT_REMOTE_TOKEN`, `OPEN_ARTIFACT_PUBLISH` and
`OPEN_ARTIFACT_REMOTE_INSECURE_HTTP` from the environment `grok` starts in. `~/.agents/open-artifact/preset.json` works
however Grok was started, and `open-artifact remote add <name> <https://host>` links a server yourself. See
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

Only for Grok Build on your own computer. Grok Bot runs its agents in a cloud machine, where the artifact pages on
`127.0.0.1` cannot be reached. Grok Build's desktop Agents Window was not checked: it reads Cursor's plugin format
(`.cursor-plugin/`), which this folder does not carry.

## What was checked

Grok Build 2.0.9 on macOS, through `grok` and `grok -p`: the plugin installs and validates
(`grok plugin validate`), loads its skill, hooks and MCP server, makes an artifact owned by the Grok session, receives a
comment through `PostToolUse` after a resumed session's tool call, and continues a turn with a comment through `Stop`.
Windows was not checked.
