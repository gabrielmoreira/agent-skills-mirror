# Open Artifacts plugins

One skill, `open-artifacts`, and a plugin for each agent app that carries it. Every plugin runs the same local
Open Artifacts daemon: one artifact server and one page frame (the Shell at `http://127.0.0.1:<port>/a/<id>`) for
every type, with each type's own editor and comments inside. `/open-artifacts slides …` makes a deck,
`/open-artifacts design …` a design canvas, `/open-artifacts whiteboard …` a board, `/open-artifacts sheets …` a spreadsheet, `/open-artifacts data …` a dashboard, `/open-artifacts docs …` a doc, `/open-artifacts motion …` an animated film, `/open-artifacts page …` a free HTML page (a tool, mini game or explainer).

| Folder | For | Gives the agent | Comments sent from the page reach the agent |
|---|---|---|---|
| [`claude-code/`](claude-code/README.md) | Claude Code (CLI, desktop, IDE) | MCP tools, skill, hooks, monitor | at session start, with the person's next message, at the end of a turn (the turn goes on), and while the session idles (monitor) |
| [`codex/`](codex/README.md) | Codex (CLI, app) and ChatGPT desktop | MCP tools, skill, hooks | at session start, with the next message, at the end of a turn; an idle thread gets a message queued with `codex queue` |
| [`cursor/`](cursor/README.md) | Cursor (editor) | MCP tools, skill, hooks | at session start, after each tool call, and at the end of a turn as a follow-up message |
| [`copilot/`](copilot/README.md) | GitHub Copilot CLI, VS Code agent mode (Copilot harness) | MCP tools, skill, hooks | at session start, with the next message (CLI), at the end of a turn |
| [`antigravity/`](antigravity/README.md) | Google Antigravity (`agy` CLI, app) | MCP tools, skill, hooks, a new conversation started from an artifact's page with the model you pick (while the app is running) | at session start, before each model call, at the end of a turn (the turn goes on); an idle conversation is started with `agentapi send-message` |
| [`grok/`](grok/README.md) | Grok Build (`grok` CLI and terminal UI) | MCP tools, skill, hooks | after each tool call, and at the end of a turn (the turn goes on); an idle session gets them on its next turn |
| [`zcode/`](zcode/README.md) | ZCode | MCP tools, skill, hooks, extension | at session start, with the person's next message, at the end of a turn (the turn goes on), and while the session idles (the extension starts a turn the moment they are sent) |
| [`devin/`](devin/README.md) | Devin (the `devin` CLI, Devin Desktop's local agent) | MCP tools, skill, hooks | at session start, with the person's next message, at the end of a turn (the turn goes on) |
| [`orca/`](orca/README.md) | Orca (the agents in its terminals) | pages as tabs in Orca's browser, a sidebar panel, a status bar item; for agents with no plugin of their own, an MCP server you add in Orca's settings | through each agent's own plugin; when the agent is done (idle), the plugin also types one fixed line into its terminal so the turn starts (a worker on `harness-kit` that answers `held`) |
| [`dsh/`](dsh/README.md) | DeepSeek Harness | native tools, the Open Artifacts sidebar page, comment cards, `/open-artifacts`, a new session started from an artifact's page with the model and reasoning effort you pick | right away: a new turn when the session idles, added to the running turn otherwise (a full adapter, L3) |
| [`pi/`](pi/README.md) | Pi (`pi` CLI) | native tools, skill, system prompt section, `/open-artifacts` | right away: the owner's words as a user message (a new turn when Pi is idle, steered into the running turn otherwise), anyone else's as a custom message the model reads (a full adapter, L3) |
| [`omp/`](omp/README.md) | OMP (`omp` CLI) | native tools, skill, system prompt, `/open-artifacts` | right away: the owner's words as a user message (a new turn when OMP is idle, steered into the running turn otherwise), anyone else's as a custom message the model reads (a full adapter, L3) |
| [`hermes/`](hermes/README.md) | Hermes Agent (CLI and gateway) | native tools, skill | in the gateway, right away: the owner's words as a new turn of the session that owns the artifact; anyone else's wait for its next turn, where the model reads them as data (a full adapter over `open-artifacts harness --stdio`, L3) |
| [`chatgpt/`](chatgpt/README.md) | ChatGPT on the web | MCP tools over HTTPS, a card | in the next tool result, or when the person presses "Send comments to ChatGPT" on the card |
| [`../skills/open-artifacts/`](../skills/open-artifacts/SKILL.md) | any other agent that reads skills (`npx skills add openartifactsai/open-artifacts-skills -g`) | the command line | in the result of any call, or by `wait` |

Whatever the app, comments also come back in the `messages` of any Open Artifacts tool result, and an agent can
wait for them (`ArtifactComments {action: "wait"}`). A full thread ID and its unique prefix identify the same discussion across adapters.

Comments go to the session that owns the artifact. One the person made on the home page or opened from a folder has
no owner session: what is sent from it waits, and goes once to the session that becomes its owner, by `adopt`, by
writing it through the tools, or because the person picked that session in the page's Ask pane (under its message box it lists the
sessions online now, and offers a new session in each connected app that can start one, and in an app the daemon
starts through its own command line: Antigravity, while it is running, and each agent of Paseo and Orca, while they
run (**Paseo · Claude**, **Orca · Cursor**, with the models and efforts that app lists); under **Recent sessions** it also lists the
conversations of such an app that the daemon heard from in the last day and can wake, Antigravity's among them; what
is in the box goes with the artifact;
with neither, it offers a prompt to paste into a session; an empty artifact is handed over the same way on its own
page too, with what the person says it should be; once a session has it, the same picker beside **Send** starts on
that session and lets the person move the artifact to another one or to a new session). A comment that names the agent with `@` is sent
the same way as **Send to agent**. Docs follow-ups submitted with that box checked reach the same owner session.

`/open-artifacts new-type` asks the agent to make a type of its own rather than an artifact, with the skill's
`reference/new-type.md` and the `open-artifacts types new | check | from | list | pack` commands
([Making your own artifact types](../docs/custom-types.md)); `types from` takes a page artifact or a page saved from
claude.ai (a folder or `.html`). `types enable`, `types disable`, `types trust`,
`types untrust`, `types install`, `types update`, `types uninstall`, `types publish`, `types unpublish` and
`publish --with-type` are the person's: like `cloud`, `remote` and `site`, they refuse to run inside an agent's session
(`types publish` puts a type of this computer in a site's catalog, so artifacts of it publish there; `types install
https://<site>/t/<id>` installs one from its page on a site, through that site's remote when there is one). An agent
on a site's MCP lists and makes artifacts of the types published there, never publishes or changes one. `open-artifacts import <zip>` brings an artifact's archive in from
another computer, and `open-artifacts import <copy link>` (or `Artifact {action: "import", source: "<copy link>"}`,
an action of kind `write` that needs `create`) makes a local copy of an artifact shared to the web from its copy link
(`https://openartifacts.net/a/<id>/copy`), or of a design canvas shared publicly on claude.ai from its link
(`https://claude.ai/artifact/<id>`), as a design artifact; a site's MCP does not make copies.
Sharing an artifact to a site (`open-artifacts account login`, `open-artifacts site add | login | remove | default | enable | disable`,
`open-artifacts share`, with or without `--site`; [Sharing an artifact to the web](../docs/sharing.md)) is the person's
too: no tool does it, and these commands refuse inside an agent's session (`site list`, `site status`, `share <id> --status`,
`--refresh` and `share list` still answer). The person shares from the Share panel's "Anyone
with the link" section or from their own terminal. Deleting a shared artifact keeps its link live, and the agent's
delete answer says so (`web_share`). `site <name> --agent-may-publish on|off` is the person's as well. A share that answers `scope_missing` needs the person to run `open-artifacts site
login <site>`; one that answers `upgrade_required` carries the site's address, which the agent gives the person. So is
sharing a library folder (`open-artifacts folder share`, but `--status`) and letting a folder file its source's new
artifacts by itself (`folder follow <id> auto`); `folder list | show | create | rename | describe | home | move |
delete` are an agent's when the person asks, and what it files in a shared folder waits for the person
([the library page and its folders](../docs/library.md)).

A page that asks a model (`use("sample")`) can be answered by an agent app with its own model and plan, once the
person picks that app in the consent dialog. The daemon reaches each app by the best way it has
([Answering pages' model calls](../docs/integrating/sampling.md#other-ways-your-app-can-answer)):

| App | Answers by | Notes |
|---|---|---|
| Pi | its adapter (`sample.create`) | the session's model, with images when that model reads them; streaming, page tools, cancel |
| OMP | its adapter (`sample.create`) | the tiers from your `smol` / `default` / `slow` roles, images when the session's model reads them; streaming, page tools, cancel |
| DeepSeek Harness | its adapter (`sample.create`) | its default model (the session's for "the model you use"), text only; streaming, page tools, cancel |
| Hermes Agent | its adapter (`sample.create`, through `open-artifacts harness --stdio`) | your active Hermes model (`ctx.llm`), text only; the answer arrives in one piece, page tools are described in text, a request cannot be stopped; a model the page names only with `llm.model_override` granted |
| Claude Code, GitHub Copilot CLI | its command line (`generate` in the shipped profile, run with no tools) | listed only when `claude` / `copilot` is found on this computer |
| Codex, Cursor | its command line (`generate`, run read-only) | listed only when `codex` / `cursor-agent` is found; the dialog says the command line can still read files while it writes |
| any MCP client that declares `sampling` | MCP sampling (`sampling/createMessage`) | the answer arrives in one piece; through `open-artifacts mcp` or HTTP MCP |
| Antigravity, ZCode, Devin, Grok Build, ChatGPT | MCP sampling only, if their MCP client declares it | no adapter that declares `caps.sample` and no `generate` in their profiles |

How far each row was checked: the adapters' rows (Pi, OMP, DeepSeek Harness, Hermes Agent) are what their code and
tests show, against the kit's fake daemon with the app's model call faked: the apps themselves were not run for
them. Each command-line entry was checked against one captured run of that app's command line. MCP sampling was
tested with a fake MCP client only.

An app whose adapter later declares `caps.sample` answers by it instead of its command line.
`open-artifacts doctor --harness <name>` says which way an app answers by, or why it cannot.

A page can also call tools of MCP servers (`use("mcp")`): the connectors set up on this computer, or, as
`host:<name>`, a server an agent app lends through its adapter (Harness API feature `mcp.proxy`,
[Lending your app's connectors to pages](../docs/integrating/connectors.md)). None of the plugins here lends its
servers.

Pages open where the person already is: in the app itself when its adapter can show them (DeepSeek Harness), else
in the agent app's built-in browser (Codex, Cursor, Claude, Antigravity, VS Code), which the agent opens with the page's
`view_url`. The daemon opens the computer's browser only when the agent asks it to (`Artifact {action: "open"}`), which
it does when it has no browser of its own. When the person has turned on "Open agents' artifacts in this app" in Open
Artifact Desktop (off by default), that browser step goes to the app instead (`opened_in: "desktop"`).

On a Gemini model (Antigravity), design work pairs well with Google's `gemini-frontend-design` skill. No plugin
here ships it: [the Antigravity guide](antigravity/README.md#recommended-with-gemini-models-gemini-frontend-design)
has the link and how to install it.

Building your own agent app rather than using one of these? Read
[Integrating Open Artifacts into an agent product](../docs/integrating.md): the same tools, pages in your UI, and
comments into your sessions, on `@openartifactsai/harness-kit` or over `open-artifacts harness --stdio`.

## Install and upgrade

Follow your app's guide above. GitHub Releases includes `open-artifacts-plugins.zip` with the prebuilt plugin
folders, the ChatGPT web connector and the local marketplace catalogs. For an agent with no plugin, the prebuilt skill
installs with `npx skills add openartifactsai/open-artifacts-skills -g` and upgrades with `npx skills update`: each release's
Publish to npm run commits `skills/open-artifacts/` (under `skills/`, with `skills/README.md` as the repository's README)
to `openartifactsai/open-artifacts-skills` and tags it, with `scripts/publish-skills-repo.mjs`. The
[quick start](../README.md#1-as-a-plugin-in-your-agent-app-recommended) covers installation from npm for DeepSeek Harness,
Pi and OMP.

### Switching from the `open-artifact` plugin

Up to 0.22 this project was called Open Artifact, and its plugins were named `open-artifact` (on npm
`dsh-open-artifact`, `pi-open-artifact` and `omp-open-artifact`; the command line was `@open-artifact/cli`). From 0.23
the plugins are named `open-artifacts`, and the catalogs in `open-artifacts-plugins.zip` list only those, so an
upgrade in place does not reach them: switch once. Until you do, the old plugin keeps working. Its runtime updates
itself as before, to the last release under the old name (0.23.0, the same code as `@openartifactsai/cli` 0.23.0) and
from there to each new release of `@openartifactsai/cli`. Your artifacts and settings stay where they are.

To switch, uninstall the old plugin, then install `open-artifacts` the way your app's guide says: each guide's
"Switching from …" section has the commands. Keep only one of the two, since both give the agent the same tools and
the old `/open-artifact` skill would stay beside `/open-artifacts`. The command line moves the same way:
`npm uninstall -g @open-artifact/cli && npm install -g @openartifactsai/cli`, and the command is `open-artifacts`.

## Build from source

```bash
npm ci && npm run build            # the Shell, frame-host and the types' editors (dist/, artifact-types/*/scripts/)
node scripts/build-plugins.mjs     # builds the skill, then dist/plugins/<name>/ and the marketplace files
```

`dist/plugins/` is then a marketplace folder for Claude Code (`.claude-plugin/marketplace.json`), Codex
(`.agents/plugins/marketplace.json`), Cursor (`.cursor-plugin/marketplace.json`) and the Copilot CLI
(`.github/plugin/marketplace.json`), and for Grok Build (`.grok-plugin/marketplace.json`), with one installable folder per
plugin. Each plugin carries the skill with the daemon vendored in `skills/open-artifacts/vendor/`. The skill folder, like
every runtime folder built here, also has `scripts/open-artifact.mjs` and `vendor/open-artifact.mjs` (small files that
run the new entry and bundle) and the `openArtifact.protocols` field beside `openArtifacts.protocols`: an
`open-artifact` plugin of 0.22 still installed on the same computer finds and starts this runtime by those names.

`node scripts/build-plugins.mjs --only codex` builds one; `--no-skill` reuses the built skill.

`dsh/` is different: it is an npm workspace package (`dsh-open-artifacts`) with its own build, `node plugins/dsh/scripts/build.mjs`
(run by `npm run build`), which writes `lib/` and vendors the daemon into `vendor/`. DeepSeek Harness installs it from
that folder; `build-plugins.mjs` leaves it alone.

`pi/` and `omp/` are npm packages too (`pi-open-artifacts`, `omp-open-artifacts`), staged by `scripts/build-npm.mjs`;
both are loaded as TypeScript as they are. OMP scans the `skills/` folder of an installed extension package, so
`omp-open-artifacts` carries the skill there (rendered for OMP; an installed copy rewrites it with the installed types once its
daemon answers). OMP 19.2.1's marketplace installer refuses npm sources, so there is no OMP catalog in `dist/plugins`:
install `omp-open-artifacts` from npm directly (`omp plugin install npm:omp-open-artifacts`).

`orca/` is an Orca app plugin, not an agent plugin: `build-plugins.mjs` bundles its worker (`src/main.mjs`, with
`harness-kit`) into `dist/main.mjs`, copies the manifest, the panel (`panel/index.tsx`, which Orca compiles when it loads)
and the icon, and adds no skill. Orca installs it from a repository whose root is that folder, `openartifactsai/open-artifacts-orca`
(`orca plugin install openartifactsai/open-artifacts-orca` takes the newest `vX.Y.Z` tag): each release's Publish to npm run commits the
build there and tags it, with `scripts/publish-orca-repo.mjs`. The worker sends the current agent status after attaching a session if the status changed while the daemon was confirming it.
Its panel tests run under Orca's own runner (`orca plugin test plugins/orca`), and `npm test` runs the worker tests.

`grok/` is copied like the other folders. Grok installs a plugin from a GitHub repository whose root is the plugin,
`openartifactsai/open-artifacts-grok` (`grok plugin install openartifactsai/open-artifacts-grok --trust`): each release's Publish to npm run
commits `dist/plugins/grok` there and tags it, with `scripts/publish-grok-repo.mjs`. That repository is also what is
submitted to the Grok plugin marketplace.

`hermes/` is a Hermes Agent plugin in Python (standard library only) that runs `open-artifacts harness --stdio`.
Hermes loads it from `~/.hermes/plugins/open-artifacts` as it is: there is nothing to build, and it is copied into
`dist/plugins/hermes/` with the skill like the other folders. It runs the runtime that skill carries
(`skills/open-artifacts/scripts/open-artifacts.mjs`, with the `node` on the PATH), and the `open-artifacts` on the PATH
when the folder has none (a source checkout).

## Use a server instead of this computer

Each plugin can link the daemon to an Open Artifacts server, so artifacts are published there. The daemon reads
`OPEN_ARTIFACTS_REMOTE`, `OPEN_ARTIFACTS_REMOTE_NAME`, `OPEN_ARTIFACTS_REMOTE_TOKEN`, `OPEN_ARTIFACTS_PUBLISH` and
`OPEN_ARTIFACTS_REMOTE_INSECURE_HTTP` once, when it starts ([README](../docs/connecting-agents.md#set-computers-up-in-advance)).
It takes them from the process that started it, usually a plugin's MCP bridge, and the bridge gets only what its app
gives it: Claude Code and the Copilot CLI pass their own environment on, Codex, Cursor and Grok Build do not (see the table). One
daemon serves every app on the computer, so whichever app starts it first decides its environment; a daemon that is
already running keeps what it started with (`open-artifacts daemon stop`, and the next tool call starts it again; or
`open-artifacts daemon restart` in your own terminal, which agents' sessions are refused).

`preset.json` in the Open Artifacts folder takes the same keys and works for every app, however it was started:

```json
{ "OPEN_ARTIFACTS_REMOTE": "https://artifacts.example.com", "OPEN_ARTIFACTS_PUBLISH": "auto" }
```

| Plugin | Point it at a site | Turn on publishing by itself | Verified how |
| --- | --- | --- | --- |
| Claude Code | The plugin's **Open Artifacts server** setting (`userConfig.remote`, asked when the plugin is enabled; reaches the daemon as `OPEN_ARTIFACTS_PLUGIN_REMOTE`, used only when `OPEN_ARTIFACTS_REMOTE` is unset); or `OPEN_ARTIFACTS_REMOTE` in the environment `claude` starts in; or `preset.json`. | `OPEN_ARTIFACTS_PUBLISH=auto` in that environment or `preset.json`; or `open-artifacts remote auto on`, or the Share panel. | Claude Code 2.1.318, `claude -p --plugin-dir` with a probe MCP server: a `userConfig` value reaches `.mcp.json`'s `env` (empty when unset) and the shell's variables reach the server. `claude plugin validate` passes. |
| Codex | `preset.json`. Codex starts MCP servers with only `HOME`, `LOGNAME`, `PATH`, `SHELL`, `USER`, `LANG`, `LC_ALL`, `TERM`, `TMPDIR`, `TZ` and the server entry's own `env`, so variables in your shell never reach the plugin's bridge; the plugin format (Agent Plugins 1.0 `mcp.json`) has no install-time setting. | `OPEN_ARTIFACTS_PUBLISH: "auto"` in `preset.json`; or `open-artifacts remote auto on`, or the Share panel. | Read from Codex's source (`codex-rs/rmcp-client/src/utils.rs`, `DEFAULT_ENV_VARS`) and the Agent Plugins `mcp.json` schema. Not run (no Codex here). |
| Cursor | A team admin sets the plugin variable **Open Artifacts server** (`OPEN_ARTIFACTS_SERVER`) in the Cursor dashboard (Plugins, Configure); or `OPEN_ARTIFACTS_REMOTE` in the environment Cursor starts in (the plugin's `mcp.json` forwards the five variables with `${env:…}`, since Cursor passes no other environment to MCP servers); or `preset.json`. | `OPEN_ARTIFACTS_PUBLISH=auto` in that environment or `preset.json`; or `open-artifacts remote auto on`, or the Share panel. | cursor-agent 2026.11.13, `--plugin-dir` with the plugin's own `plugin.json` and `mcp.json` around a probe server: a variable from the shell arrives; the shell's environment is not inherited otherwise; an unset variable or plugin variable arrives as the literal `${…}`, which the daemon treats as unset. Setting the variable in the team dashboard and the Cursor app itself were not tried. |
| Copilot (CLI, VS Code agent mode) | `OPEN_ARTIFACTS_REMOTE` in the environment `copilot` starts in, or `preset.json`. No install-time setting in the plugin format. | `OPEN_ARTIFACTS_PUBLISH=auto` there or in `preset.json`; or `open-artifacts remote auto on`, or the Share panel. | Copilot CLI 1.0.114, `copilot -p --plugin-dir` with a probe server: the shell's variables reach a plugin's MCP server (GitHub's docs say only `PATH` and a few others are inherited: if a later version follows the docs, use `preset.json`). VS Code agent mode not tried. |
| Antigravity | `preset.json`. No install-time setting in the plugin format, and whether the app passes its environment to a plugin's MCP server is not documented. | `OPEN_ARTIFACTS_PUBLISH: "auto"` in `preset.json`; or `open-artifacts remote auto on`, or the Share panel. | Antigravity's plugin and MCP docs read; not run. |
| Devin | `preset.json`. The plugin has no install-time setting, and whether Devin passes its environment to a plugin's MCP server is not documented. | `OPEN_ARTIFACTS_PUBLISH: "auto"` in `preset.json`; or `open-artifacts remote auto on`, or the Share panel. | Devin's plugin and MCP docs read; not run. |
| Grok Build | `OPEN_ARTIFACTS_REMOTE` in the environment `grok` starts in (the plugin's `.mcp.json` forwards the five variables with `${NAME:-}`, since Grok passes no other environment to MCP servers), or `preset.json`. No install-time setting in the plugin format. | `OPEN_ARTIFACTS_PUBLISH=auto` there or in `preset.json`; or `open-artifacts remote auto on`, or the Share panel. | Grok Build 2.0.9 with a probe in the installed `.mcp.json`: `${GROK_PLUGIN_ROOT}` and `${NAME:-}` expand (an unset variable arrives empty, which the daemon treats as unset), and no variable it does not name reaches the server. |
| DeepSeek Harness (`dsh/`) | `OPEN_ARTIFACTS_REMOTE` in the environment DeepSeek Harness runs in (the plugin starts the daemon with its whole environment), or `preset.json`. | `OPEN_ARTIFACTS_PUBLISH=auto` there or in `preset.json`; or `open-artifacts remote auto on`, or the Share panel. | Read from the plugin's code (`daemonOptions` copies `process.env`). Not run. Its `cordis.patch.yml` config has no server setting: whether DeepSeek Harness shows a plugin's config to the person could not be confirmed. |
| ChatGPT on the web | The environment of `open-artifacts chatgpt`, or `preset.json`. | `OPEN_ARTIFACTS_PUBLISH=auto` there or in `preset.json`; or `open-artifacts remote auto on`. | Read from the code (the command starts the daemon with its own environment). Not run. |
| Any agent using the skill | The environment the agent runs `open-artifacts` in, or `preset.json`. | `OPEN_ARTIFACTS_PUBLISH=auto` there or in `preset.json`; or `open-artifacts remote auto on`. | Read from the code, as above. Not run. |

An app opened from the Dock or the Start menu does not see variables from your shell profile: use `preset.json` there.
Turning publishing by itself off again, and choosing the default server, are left to the person (`open-artifacts remote
auto off`, `open-artifacts remote default <name>`, or their newer spellings `config set sharing.autoShare manual` and
`open-artifacts site default <name>`, or the Share panel). No agent tool changes them.

### Rolling a preset out to a team

- **Where:** `preset.json` in the Open Artifacts folder, `~/.agents/open-artifacts/preset.json` on macOS and Linux and
  `%USERPROFILE%\.agents\open-artifacts\preset.json` on Windows (or `$OPEN_ARTIFACTS_HOME/preset.json` when that is
  set; Codex, Cursor and Grok Build do not pass `OPEN_ARTIFACTS_HOME` to the plugin either, so keep the default folder there). It is
  read when the daemon starts. A management tool can drop it before the person first uses an agent app.
- **Precedence:** what the person set wins (`settings.json`, `remotes.json`, `open-artifacts remote …`, the Share
  panel), then the environment, then `preset.json`, then the defaults. A preset adds its site once: a site the person
  removed is not added again, and a token that was used is never sent again. An address, its name and its token
  travel together: a token in `preset.json` is not paired with an address from the environment, nor is
  `OPEN_ARTIFACTS_REMOTE_INSECURE_HTTP`.
- **Which sites:** `OPEN_ARTIFACTS_DEFAULT_SITE` (the default site's name, `official` or a site's) sets `sharing.defaultSite` while the
  person has chosen none. `OPEN_ARTIFACTS_OFFICIAL_SITE=0` (also `false`, `no`, `off`) turns the official site off for
  this computer and the person cannot turn it on; either source of the preset is enough.
- **Signing in:** without a token, the daemon starts a device sign-in that the person approves in the browser (the
  link is in `open-artifacts remote status`, the Share panel and the agent's next tool result). This is the safest
  route. A token (`open-artifacts-host link-token --user <email>`) signs the computer in with no approval; put it in
  `preset.json` with mode 0600 (owner only: `chmod 600`), not in an environment variable, which other processes of
  the same user can read. The daemon still uses a `preset.json` holding a token that others can read, but says so
  in its log (`daemon.log`).
- **Plain http:** only for this computer and a private network (private addresses, `.local`, `.lan`, `.home.arpa`,
  `.internal`, one-word names, `nip.io`/`sslip.io` names that spell only private addresses); decided by the name,
  never by what it resolves to. `OPEN_ARTIFACTS_REMOTE_INSECURE_HTTP=1` allows any host and makes the daemon warn
  that the token and the artifacts cross the network unencrypted: do not roll it out for a site on the internet.

## Where artifacts go

A call that names no folder leaves the choice to the daemon. With nothing set, it goes by the app's harness profile
(`policy.artifacts`):

| App | New artifacts go to | To use your Open Artifacts folder (`~/OpenArtifacts/<project>/<slug>`) |
| --- | --- | --- |
| Claude Code | `<workspace>/artifacts/<slug>` | `claude --add-dir ~/OpenArtifacts`, or `permissions.additionalDirectories` in its settings |
| Codex | `<workspace>/artifacts/<slug>` | `codex --add-dir ~/OpenArtifacts`, or `sandbox_workspace_write.writable_roots` in `config.toml` |
| GitHub Copilot CLI | `<workspace>/artifacts/<slug>` | `copilot --add-dir ~/OpenArtifacts` |
| Cursor | `<workspace>/artifacts/<slug>` | none found for `cursor-agent` short of `--force` |
| Antigravity, ZCode, Devin, Grok Build, DeepSeek Harness, the `orca` MCP server | `<workspace>/artifacts/<slug>` | not measured |
| ChatGPT on the web | `<workspace>/artifacts/<slug>` | keep the workspace: the connector knows its artifacts by that path |
| Pi, the skill's command line, an app without a profile | `~/OpenArtifacts/<project>/<slug>` | nothing to set |

The person chooses otherwise with `open-artifacts config set artifactsLocation home | workspace` (`--local` for one
project, `--project` for the repository's own settings file), and the agent, for one artifact, with `location`. In a
Git checkout the daemon writes `artifacts/.gitignore` when it makes the folder because of an app's default, so the
checkout stays clean. A workspace-confined daemon always uses the workspace. `open-artifacts doctor --harness <name>`,
run in the project, says where that app's sessions keep new artifacts and who chose it, and warns when the app was not
told it may write the Open Artifacts folder. The whole of it, with what was measured in each app:
[docs/settings.md](../docs/settings.md).

## How a plugin reaches the daemon

- **MCP server:** `node <plugin>/skills/open-artifacts/scripts/open-artifacts.mjs mcp --harness <name>`, a stdio
  bridge to the daemon's `/mcp`, which it starts when none runs.
  The `--harness` it names wins over the session variables of other agent apps (`CLAUDECODE`, `CODEX_THREAD_ID`), which
  an app started from inside another agent's session inherits.
- **Hooks:** `… open-artifacts.mjs hook <event> --harness <name>` registers the session (and its processes, so the MCP
  bridge's calls are tied to it) and prints the messages that wait, in the app's own hook format: Claude Code and
  Codex `hookSpecificOutput.additionalContext` and Stop `decision: "block"`; Cursor `additional_context` and stop
  `followup_message`; Copilot `additionalContext`, `userPromptTransformed` → `modifiedTransformedPrompt`, and
  `agentStop` `decision: "block"`; Antigravity `injectSteps` system messages and Stop `decision: "continue"`; Devin
  Claude Code's shape, with the folder from `DEVIN_PROJECT_DIR` (its hook input names none); Grok Build
  `PostToolUse` `additionalContext` and Stop `decision: "block"` (its SessionStart only registers).
- **`--session-env <VAR>`:** `mcp --session-env ORCA_PANE_KEY` takes the session id from that variable, for an app
  that sets it in every terminal (Orca), so it cannot be a profile's `sessionEnv` without marking the person's own
  commands as an agent's.
- **Version:** `… open-artifacts.mjs --version` (or `-v`) prints the version of the runtime a plugin carries.
- **Harness profiles** (`packages/daemon/harnesses/<name>.json`) give the page the agent's name ("Ask Claude",
  "Ask Codex", …) and the session variable.

A daemon started with `OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1` (for an app that sandboxes its agents) keeps every
call to the caller's workspace: folders, file paths in arguments and listings; see
[docs/integrating/security.md](../docs/integrating/security.md#a-sandboxed-agent-workspace-folders-only).

## What was checked

| | |
|---|---|
| Claude Code 2.1.318 | `claude plugin validate` passes for the plugin and the marketplace. A headless run with `--plugin-dir` lists the types through the plugin's MCP tools; with a page request queued for the session, the SessionStart hook handed it to Claude, which edited the board. |
| GitHub Copilot CLI 1.0.105, 1.0.112 | A run with `--plugin-dir`: the plugin's MCP server and hooks load (`${PLUGIN_ROOT}` expands in the hook command); a queued page request reached Copilot, which edited the board. With 1.0.112, `copilot plugin marketplace add ./dist/plugins` and `copilot plugin install open-artifacts@open-artifacts` enable the plugin from `dist/plugins/copilot`; `copilot -p` used the skill and made a whiteboard in the run's folder, owned by the session (the page says "Ask Copilot"). A comment sent from the page reached a resumed session, which moved the card and replied, resolving the thread; one sent mid-turn came back from `agentStop` and the turn went on. `sessionStart` added context is not kept across a resume (the next resume no longer knew the request), so a session started with a prompt now gets the messages in that prompt (`userPromptTransformed`), which is kept: Copilot made the change and, resumed again, quoted the request. |
| Antigravity 2.32.1 (app) | Installed by copying `dist/plugins/antigravity` to `~/.gemini/config/plugins/open-artifacts/` (no `agy` CLI here, so no `agy plugin validate`), conversations started with the app's `agentapi`. The skill is listed; after an app restart the MCP server loads as `open-artifacts_open-artifacts` and `Artifact {action: "list", scope: "types"}` returns the types (Antigravity asks the person to allow the call). With page messages queued for the conversation, `SessionStart` started the daemon and registered the `conversationId`, `PreInvocation` added them as a system message, and `Stop` kept the turn going once with them as its reason. A new conversation from an artifact's page was checked by hand with Antigravity 2.37.0 on macOS: `agentapi new-conversation` with a model and a title created the conversation and printed its id, which the daemon read, and a prompt beginning with `-` passed safely after `--`. Not automated, and not tried on Windows or Linux. |
| Grok Build 2.0.9 (`grok`) | `grok plugin validate` passes; `grok plugin install <dist/plugins/grok> --trust` loads the skill, the three hooks and the MCP server (`grok inspect`), and takes the place of the Claude Code plugin Grok also reads. `grok -p` made a whiteboard in the run's folder, owned by the session (`SessionStart` registered it). A comment sent from the page reached a resumed session (`--resume`) through `PostToolUse` after its first tool call; another, waiting when a turn asked to use no tools ended, came back from `Stop` and the turn went on to add the sticky it asked for. The Agents Window (desktop) and Windows were not tried. |
| Codex 0.169.0-alpha.11.1 (in ChatGPT.app) | `codex plugin marketplace add dist/plugins` and `codex plugin add open-artifacts@open-artifacts`; runs with `codex exec --approve-for-me`. The MCP server loads, the skill is read from the plugin, and a whiteboard was made in the run's folder (`artifacts/<slug>`), owned by the thread. Codex starts the MCP server in the plugin's folder and names only the thread (`_meta.threadId`) on each call, so the daemon takes the thread's folder from its hook, or, before the hooks are trusted, from the thread's rollout file (`~/.codex/sessions/…/rollout-…-<thread>.jsonl`). A page comment sent to the agent waited for the thread; `codex exec resume <thread>` read it, renamed the note and replied, resolving the thread. In the ChatGPT desktop app, a comment sent from a deck while its thread was idle was queued with `codex queue` and ran at once: Codex changed the title and replied. The hooks were not run here (they need trust in `/hooks`). |
| Cursor CLI 2026.11.13 (`cursor-agent`) | Installed by copying `dist/plugins/cursor` to `~/.cursor/plugins/local/open-artifacts`; runs with `cursor-agent -p --force` (without it every tool call is refused). The MCP server loads as `plugin-open-artifacts-open-artifacts`, and a whiteboard was made in the run's folder (`artifacts/<slug>`), owned by the chat: `sessionStart` registered it. `cursor-agent -p` runs `sessionStart` (not on `--resume`), `beforeMCPExecution`, `postToolUse` and `sessionEnd`, never `stop`, and gives the MCP server no session variable (its folder is the workspace). With a page request waiting, a resumed chat asked only to run `ls` got it from `postToolUse` as added context and renamed the note. In the Cursor app (3.30.8), a deck was made and opened in its built-in browser; a comment sent to the agent while the chat was idle waited (Cursor has no way to start a turn in an idle chat from outside) and was handed over by the hooks on the person's next message: Cursor added the subtitle, but its auto-review (Smart Mode) blocked the reply as an outside write, and the model did not ask for approval, so the thread stayed waiting. The tools now carry `openWorldHint: false`, and their words say the threads are the person's own, kept in the artifact's folder. |
| ChatGPT | The connector was driven over MCP (initialize, tools, the card resource, publish with files, read, ShowArtifact, comments in the next result, a wrong path, a foreign Origin); the card was rendered with a stand-in `window.openai`. Not tried in ChatGPT itself. |
| ZCode 3.19.1 | Installed and updated through a local-folder marketplace (a built `dist/plugins/zcode`; the release ZIP's `zcode/` folder is the same layout). The first-use `sessions.write` grant dialog appears once. Sessions show present with their running/idle status, and a message sent to an idle session is delivered the moment it is sent. The queued paths (session start, the person's next message, the end of a turn) were verified before the wake delivery was reworked, and not re-run after. Not individually checked: several comments sent at once, delivery of what waited through a reconnect, and session removal (the app has no close-session control). On Windows the daemon ends with the app, so pages cannot send while ZCode is closed. |
| Devin (documentation of CLI 3000.16) | Not run in Devin. The built `dist/plugins/devin` was driven as Devin's plugin docs describe: the MCP server started in the plugin's folder with `${PLUGIN_ROOT}` expanded and `PLUGIN_ROOT` set, the hook commands run through `sh` with Devin's stdin (`hook_event_name`, `session_id`) and `DEVIN_PROJECT_DIR`. The session was registered with the project's folder, a whiteboard made through the tools landed in `<project>/artifacts/`, owned by the session, and messages that waited came back as added context and as `Stop`'s reason. Not checked: Windows, and Devin Desktop's several sessions in one background process. |
