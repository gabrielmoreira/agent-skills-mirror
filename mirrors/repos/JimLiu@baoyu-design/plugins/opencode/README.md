# Open Artifacts for OpenCode

[中文](README.zh-CN.md)

Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as
folders of files that open in one local page where you view, edit and comment, made by
[OpenCode](https://opencode.ai). Type `/open-artifacts slides a 6-slide pitch for this repo` (or `design …`,
`whiteboard …`, `sheets …`, `data …`, `docs …`, `motion …`, `page …`).

This is an OpenCode plugin (`opencode-open-artifacts`). It is a full adapter (L3) over the Harness API, built on
`@openartifactsai/harness-kit`, and it carries the Open Artifacts runtime (`@openartifactsai/cli`).

It needs OpenCode 2 (tested with 2.5.1, the command line of OpenCode Desktop included). OpenCode 1 is not supported:
its plugins are written against another API, and it has no `opencode plugin` command.

## Install

`open-artifacts agents list` shows whether OpenCode has the plugin and which version (Desktop: **Agent plugins** in
the sidebar). `open-artifacts agents install opencode` (Desktop: **Install**) runs `opencode plugin add
opencode-open-artifacts@<version>`, pinned to the version of that Open Artifacts (OpenCode fetches it from npm). After
Open Artifacts is updated, `agents update opencode` (Desktop: **Update**) takes the older entry out of OpenCode's
`plugins` and adds the newer version; `agents uninstall opencode` runs `opencode plugin remove`. A running OpenCode
reads its changed configuration by itself; new sessions have the plugin. `open-artifacts agents guide opencode` prints
the same steps.

By hand:

```bash
opencode plugin add opencode-open-artifacts@<version>
```

From a source checkout of this repository, after `npm ci`, `npm run build` and `node scripts/build-skill.mjs` (the
runtime the plugin starts), put the folder's absolute path in `plugins` in OpenCode's `opencode.json`
(`~/.config/opencode/opencode.json`, or `$XDG_CONFIG_HOME/opencode/`, or `$OPENCODE_CONFIG_DIR`):

```json
{ "plugins": ["/path/to/open-artifact/plugins/opencode"] }
```

OpenCode runs the plugin's TypeScript as it is, under the Bun built into its own executable. OpenCode Desktop runs the
plugin's part for its windows (`dist/gui-experimental.cjs`, which `npm run build` builds) only for a plugin listed in
this global `opencode.json`, where `opencode plugin add` and `agents install` put it, not in a project's.

## Optional preview cards in OpenCode Desktop

To show a read-only card in chat, enable **MCP Apps** in OpenCode Desktop's experimental settings and set
`options.preview` on the plugin. You can set both in the global `opencode.json` or `opencode.jsonc`. Replace the existing
plugin string with an object, keeping the exact installed package and version or local path in `package`. Keep your
other plugins and settings.

```json
{
  "experimental": { "mcp_apps": true },
  "plugins": [
    { "package": "opencode-open-artifacts@<version>", "options": { "preview": true } }
  ]
}
```

Start a new chat and ask OpenCode to preview a deck. On OpenCode 2.5.1, the plugin registers a local MCP server
named `open_artifacts`. With MCP Apps enabled, the model gets `open_artifacts_ShowArtifact` alongside the three native
tools. The card uses `ArtifactPreview` to load slides and charts from saved Data tables. You can turn pages and
switch metrics in chat. Open the full page in the side browser to edit and comment.

The plugin leaves an existing `open_artifacts` MCP server alone. Remove `options.preview` to stop registering the
extra server. To keep plugin options on upgrade, edit only the version in `package`. If you use
`agents update opencode` or repair the installation, reapply the options after the entry is replaced.

## What it gives OpenCode

| Part | Does |
| --- | --- |
| Tools `Artifact`, `ArtifactData`, `ArtifactComments` | Given to the model directly, with the daemon's own schemas (not inside OpenCode's Code Mode, where a plugin's tools go by default). Each call names the OpenCode session and its folder, so the artifacts it makes belong to that session. A daemon error fails the call, and its text keeps everything the daemon said (a conflict's current files included). Stopping the turn stops waiting for a call; nothing else times a call out. |
| Comments and requests from the page | They reach the session that owns the artifact right away, in the OpenCode process and project it runs in. Your own words become a user message: a new turn when the session is idle, steered into the running turn otherwise. A collaborator's comment or a system message (a background task's result) becomes a synthetic message labelled "Open Artifacts" that the model reads and that is never taken for your words; it wakes an idle session the same way. What waited for the session while OpenCode was closed comes when the session attaches again. |
| System prompt | The always-on Open Artifacts prompt, as an `<open_artifacts>` part at the end of the system prompt of the agent's turns (not of titles, summaries or compaction). |
| Skill `open-artifacts` | Rendered for OpenCode (native tools, pages in the computer's browser) into `~/.agents/open-artifacts/skills/opencode/` and offered as the `open-artifacts` skill, in place of a skill of the same id another app installed in `~/.agents/skills` or `~/.claude/skills` for its command line. Rendered again with the installed types once the daemon is connected. |
| Command `/open-artifacts <type> <what to make>` | Sends your request with the skill attached, so the model has its instructions. |
| Session state | `running` while the session works and `idle` when it has settled, so pages say whether the agent is busy; a renamed session's new title shows there too, and an archived or deleted session is detached. Files OpenCode's own `write`, `edit` and `patch` tools change are reported (`agent.wrote`), so an open page follows at once. |
| Pages that ask a model (`sample`) | When you let a page use OpenCode, its calls are answered through OpenCode's `generate.text`, outside any session: on OpenCode's default model, or on the model of the session that made the artifact when the page asks for "the model you use"; an effort the page asks for becomes that model's variant when it has one. OpenCode takes one message there, so the page's instructions and turns go as one, each under its role; its tools are described in that text. Text only: no images, and the answer arrives in one piece. OpenCode takes no output cap there and returns no token counts. Stopping the call stops the request. |
| Pages in OpenCode Desktop | `Artifact {action: "open"}`, and the page that opens by itself after the agent's first write, show in the side browser of the session's tab, which comes forward. Links to Open Artifacts pages in the session's messages open there too, and **Open Artifacts library** (in the command palette and the side panel's **+** menu) opens the library page there, starting Open Artifacts when it is not running; on Home, with no session, the library opens in the computer's browser. This is the package's part for Desktop's windows (`./gui-experimental`). |
| New session from a page | "New session in OpenCode" on an artifact's page starts one in the project that holds the artifact, on the model you pick: OpenCode's chat models that call tools, with their variants as efforts and OpenCode's default model picked to start with. |

Where a page opens: in OpenCode Desktop, in the session's side browser. Otherwise it opens in the computer's browser,
and the agent gives you its `view_url` too: from OpenCode's command line and terminal UI, which have no page view; when
no Desktop window shows the session's tab (after waiting up to 8 seconds for one), or its window's browser is turned
off; and for sessions of a server Desktop connects to other than its own, whose side browser would look for the page
on that server's computer.

## Where artifacts go

New artifacts go under your own Open Artifacts folder, one folder per project: `~/OpenArtifacts/<project>/<slug>`, and
the repository stays clean. OpenCode 2 lets its agent write outside the project without asking (its default policy
allows `external_directory`). If your own `permissions` in `opencode.jsonc` ask for `external_directory`, add this rule
after yours, since the last rule that matches wins:

```jsonc
{ "action": "external_directory", "resource": "~/OpenArtifacts/*", "effect": "allow" }
```

To keep them in the project instead (`<session's folder>/artifacts/<slug>`), run `open-artifacts config set
artifactsLocation workspace` in your terminal, with `--local` for one project only. See
[Settings](../../docs/settings.md).

## How it starts the daemon

When the plugin loads, it connects to any running daemon so comments reach the sessions. Otherwise, by default,
the first Open Artifacts tool call starts the newest compatible runtime on this computer (this package's
`@openartifactsai/cli` is one) and connects. With `options.preview` enabled, connecting the extra MCP server can start
the daemon when a project loads. OpenCode loads the plugin once per project in a single process. These instances
share one Harness API connection, and each session's calls and comments go through its own project's instance.

OpenCode's executable is built with Bun, so the daemon is started with Node.js 22.18 or later, found in this order:
`OPEN_ARTIFACTS_NODE` (a path to `node`), `node` on `PATH`, the one your login shell finds (`$SHELL -ilc 'command -v
node'`, not on Windows), then the usual places (Homebrew, `/usr/local/bin`, `/usr/bin`, Volta, nvm's newest version,
mise and asdf shims; on Windows, Program Files and nvm for Windows). When none is found, the call fails and says to
install Node.js or set `OPEN_ARTIFACTS_NODE`. The daemon's output goes to `logs/daemon.out` in the Open Artifacts home.

The daemon's profile for OpenCode is `packages/daemon/harnesses/opencode.json` (harness `opencode`). OpenCode's shell
commands carry `OPENCODE_SESSION_ID`, so an `open-artifacts` command the agent runs is known as that session's, and the
commands that are the person's (publishing, sites) refuse to run there.

Set `OPENCODE_OPEN_ARTIFACTS_DEBUG=1` to have the plugin write what it does to OpenCode's stderr (the output of
`opencode serve`). To check a running session, run `open-artifacts doctor --harness opencode --session <id>` (the
`ses_…` id; the agent's shell has it in `OPENCODE_SESSION_ID`).

## Build and test

OpenCode loads `src/index.ts` as it is. The part for OpenCode Desktop's windows, `src/gui.ts`, is bundled into one
CommonJS file, `dist/gui-experimental.cjs` (the `./gui-experimental` export), by `scripts/build-gui.mjs`, with the
modules Desktop gives a plugin left out; `dist/` is not committed, and the npm package carries it. The two parts talk
through the plugin's RPC (`src/gui-rpc.ts`). The parts of OpenCode's plugin API the plugin uses are declared in
`src/opencode.ts` (the server) and `src/opencode-gui.d.ts` (the windows), so the package depends on no copy of
OpenCode. Without the bundle OpenCode still loads the plugin, and pages open in the computer's browser.

```bash
npm run build -- --only opencode              # dist/gui-experimental.cjs (part of npm run build)
node --test plugins/opencode/test/*.test.ts   # against a fake OpenCode, a fake Desktop window and the kit's fake daemon (part of npm test)
npm run e2e -- --only opencode --no-browser   # in the real OpenCode 2, when one is installed (not OpenCode Desktop itself)
```
