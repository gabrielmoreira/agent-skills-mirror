# Open Artifacts for OpenCode

[中文](README.zh-CN.md)

Slide decks, design canvases, whiteboards, spreadsheets, data dashboards, docs, animated films and design systems as
folders of files that open in one local page where you view, edit and comment, made by
[OpenCode](https://opencode.ai). Type `/open-artifacts slides a 6-slide pitch for this repo` (or `design …`,
`whiteboard …`, `sheets …`, `data …`, `docs …`, `motion …`, `page …`).

This is an OpenCode plugin (`opencode-open-artifacts`). It is a full adapter (L3) over the Harness API, built on
`@openartifactsai/harness-kit`, and it carries the Open Artifacts runtime (`@openartifactsai/cli`).

The plugin needs OpenCode 2. The native tools work with both 2.5.1 and 2.6.6. OpenCode 1 uses a different plugin API.
Development builds of OpenCode 2 (`0.0.0-dev-…`) are recognized by their `opencode plugin add` command.

## OpenCode Desktop

On **Desktop 2.6.4 or later** for macOS, Windows or Linux, enable the built-in browser and approve the plugin
when prompted. It uses `server-rpc` to ask the local OpenCode server for page addresses and `embeds` to open
pages beside the chat. Desktop may ask again when the plugin files change.

In a local session, the first write opens the artifact in the side browser. To see all your artifacts, choose
**Open Artifacts library** in the command palette or the side panel's **+** menu.

On Desktop 2.6.0–2.6.3, upgrade Desktop for these window features. To keep them on **Desktop 2.5.1**, set the
existing plugin entry in your global `opencode.json` or `opencode.jsonc` to `opencode-open-artifacts@0.33.1`
(or change just `package` for an object entry). Skip `agents update opencode` while pinned, as it replaces the entry.

If the page does not open beside the chat, ask the agent for its `view_url` (an HTTP link). With the built-in browser
enabled, right-click that link in the session and choose **Open in OpenCode's browser**. To reach the library,
open the same address in a browser with just the scheme, host and port, such as `http://127.0.0.1:4800/`.
Use the port from your link.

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

OpenCode runs the server plugin's TypeScript under its built-in Bun. Desktop loads the window plugin
from the same package through its `./gui-experimental` export.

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

Start a new chat and ask OpenCode to preview a deck. The plugin registers a local MCP server
named `open_artifacts`. With MCP Apps enabled, the model gets `open_artifacts_ShowArtifact` alongside the three native
tools. The card uses `ArtifactPreview` to load pictures of the artifact's pages and charts from saved Data tables. You can
turn pages and switch metrics in chat. Open the full page to edit and comment. OpenCode takes no messages from a card, so
**Send comments** shows the message for you to copy into the chat.

If the server connects with `tools=0` on 2.6.6, check the project's effective setting. In a macOS or Linux shell,
run `opencode api experimental.flag.get --param directory="$PWD"` from the project directory. If `data.mcp_apps`
is false, check for a project-level `experimental` block. It replaces the global block even if it sets only
unrelated options. Add `"mcp_apps": true` to that block, check for a `-mcp_apps` override in `OPENCODE_FLAGS`,
then start a new chat. The preview server works independently of the Desktop window plugin.

The plugin leaves an existing `open_artifacts` MCP server alone. Remove `options.preview` to stop registering the
extra server. To keep plugin options on upgrade, edit only the version in `package`. If you use
`agents update opencode` or repair the installation, reapply the options after the entry is replaced.

## What it gives OpenCode

| Part | Does |
| --- | --- |
| Tools `Artifact`, `ArtifactData`, `ArtifactComments` | Given to the model directly, with the daemon's own schemas (not inside OpenCode's Code Mode, where a plugin's tools go by default). Each call names the OpenCode session and its folder, so the artifacts it makes belong to that session. A daemon error fails the call, and its text keeps everything the daemon said (a conflict's current files included). Stopping the turn stops waiting for a call; nothing else times a call out. |
| Comments and requests from the page | They reach the session that owns the artifact right away, in the OpenCode process and project it runs in. Your own words become a user message: a new turn when the session is idle, steered into the running turn otherwise. A collaborator's comment or a system message (a background task's result) becomes a synthetic message labelled "Open Artifacts" that the model reads and that is never taken for your words; it wakes an idle session the same way. What waited for the session while OpenCode was closed comes when the session attaches again. |
| System prompt | The always-on Open Artifacts prompt, as an `<open_artifacts>` part at the end of the system prompt of the agent's turns (not of titles, summaries or compaction): a short one until the session has the tools ([below](#when-a-session-gets-the-tools)). An agent whose `permissions` deny the artifact tools gets none; one with some of them reads only about those. |
| Skill `open-artifacts` | Rendered for OpenCode (native tools, pages in the computer's browser) into `~/.agents/open-artifacts/skills/opencode/` and offered as the `open-artifacts` skill, in place of a skill of the same id another app installed in `~/.agents/skills` or `~/.claude/skills` for its command line. It says how to begin; the tools say the rest. Rendered again with the installed types once the daemon is connected. |
| Command `/open-artifacts <type or template> <what to make>` | Sends your request with the skill attached, so the model has its instructions. |
| Session state | `running` while the session works and `idle` when it has settled, so pages say whether the agent is busy; a renamed session's new title shows there too, and an archived or deleted session is detached. Files OpenCode's own `write`, `edit` and `patch` tools change are reported (`agent.wrote`), so an open page follows at once. |
| Pages that ask a model (`sample`) | When you let a page use OpenCode, its calls are answered through OpenCode's `generate.text`, outside any session: on OpenCode's default model, or on the model of the session that made the artifact when the page asks for "the model you use"; an effort the page asks for becomes that model's variant when it has one. OpenCode takes one message there, so the page's instructions and turns go as one, each under its role; its tools are described in that text. Text only: no images, and the answer arrives in one piece. OpenCode takes no output cap there and returns no token counts. Stopping the call stops the request. |
| Pages in OpenCode Desktop 2.6.4+ | The first write and `Artifact {action: "open"}` bring the local session's tab forward and show the page in its side browser. Links to local Open Artifacts pages in chat open there too. **Open Artifacts library** starts Open Artifacts if needed. On Home, with no session, the library opens in your default browser. |
| New session from a page | "New session in OpenCode" on an artifact's page starts one in the project that holds the artifact, on the model you pick: OpenCode's chat models that call tools, with their variants as efforts and OpenCode's default model picked to start with. |

The agent also gives you the page's `view_url`. The command line and terminal UI use your default browser.
Desktop falls back to that browser when the window plugin is unavailable or lacks approval, the window is too
narrow, the side browser is off, or the session is on another server. If a window has checked in recently, the
plugin waits up to eight seconds for the window with the session's tab to respond.

## When a session gets the tools

The three tools and their instructions are about 20,000 characters, in every request. So a session starts with about
1,000: what Open Artifacts is, when something belongs in an artifact, and one small tool, `open_artifacts`, which the
model calls to get the rest. `/open-artifacts`, the `open-artifacts` skill, an `open-artifacts://` address, a comment or
request from a page and a session started from a page bring them without that call, in the same request. Once a session
has them it keeps them, also in a fork. When the model makes the call itself, that is one more request. Tools that come
after a session's first message make the model read what it had cached of the session again, once.

To give every session the tools from its start, with their whole texts (about 29,000 characters), set the plugin's
`loading` option to `always`, or
`OPEN_ARTIFACTS_LOADING=always` in the environment OpenCode starts in
([all the plugins](../README.md#when-a-session-gets-the-tools)):

```json
{ "plugins": [{ "package": "opencode-open-artifacts@<version>", "options": { "loading": "always" } }] }
```

An agent whose `permissions` deny `open_artifacts` but not the artifact tools has those from its start too.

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

OpenCode loads `src/index.ts` directly. Desktop reads `gui/plugin.toml` (the `./gui-experimental` export,
contract 1.22), runs `gui/init.js` and loads translations from `gui/locales/{en,zh}.json`. The npm package
ships these files as written. The server API types are in `src/opencode.ts` and the RPC shared with the window
plugin is defined in `src/gui-rpc.ts`.

```bash
npm run build -- --only opencode              # validate the Desktop plugin files (part of npm run build)
node --test plugins/opencode/test/*.test.ts   # against a fake OpenCode, a fake Desktop window and the kit's fake daemon (part of npm test)
npm run e2e -- --only opencode --no-browser   # in the real OpenCode 2, when one is installed (not OpenCode Desktop itself)
```
