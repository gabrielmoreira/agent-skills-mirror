# Architecture reference

Load this reference when working across packages, daemon/Shell communication, MCP tools, hooks, hosting, or WASM crates.

## High-level data flow

```text
Agent app (Claude Code, Codex, Cursor, Copilot, Antigravity, Grok Build, ZCode, Devin, WorkBuddy, Doubao Work, Grok Bot, Kimi Work, MiniMax Code, Trae, DSH, Pi, OMP, OpenCode, ChatGPT, the Gemini app, or CLI; Orca's plugin for the agents in its terminals)
   │  MCP tools (Artifact, ArtifactData, ArtifactComments, ShowArtifact) or CLI
   ▼
packages/daemon (local open-artifacts daemon, one per machine)
   ├── Type Registry (reads artifact-types/*/artifact-type.json + SKILL.md)
   ├── Artifact Store (maps artifact ids <-> local folders, tracks changed_files)
   ├── Type Servers (spawns per-type servers via packages/type-server)
   ├── Shell & Home UI (packages/shell served at http://127.0.0.1:<port>/a/<id>)
   ├── Inbox & Wake Routing (routes page comments/"Send to agent" back to agent sessions via hooks/adapters)
   └── Remote Link (syncs published artifacts to a self-hosted Node or Cloudflare site)
```

## Package map

The runner uses Node 24 for the checkout and setup-node actions in CI and releases. The `node-version` input
separately selects the Node version for project commands.

Each CI platform runs the source type check, the unit pool and three process-isolated shards concurrently.
`scripts/run-tests.mjs` deals the slowest files first across shards. Every test runner builds its own checkout.
The original Node 24 checks aggregate all results. The Ubuntu unit runner also builds the skill and runs `scripts/build-npm.mjs`,
which emits JavaScript and declarations for the libraries in `dist/npm/`. Types used in inferred signatures
across modules must be accessible to the declaration emitter, even inside a library's runtime.

### Core platform

| Package | Responsibility |
| --- | --- |
| `packages/protocol` | Shared TypeScript types, tool schemas (`Artifact`, `ArtifactData`, `ArtifactComments`), error codes, and Shell/page/daemon contracts; `claude-link.ts` reads the links an artifact is copied from (`parseClaudeArtifactLink`, and `importLinkKind`: a share's copy link or a claude.ai link), for the daemon and the home page alike; `file-hashes.ts` (`keptHashHolds`) is the one rule for a file's hash kept by size and modification time, which every such cache follows (the share listing, the Link sync's etags, the host's etags, the frame file store, the type server's store): it is used again only when the bytes were read at least `FILE_TIME_SETTLED_MS` (3 s) after that time, so two saves of the same size within one tick of the file system's clock are not mistaken for one. |
| `packages/daemon` | Local daemon: type registry, artifact library, tool handlers (`src/tools.ts`), MCP server (`src/mcp.ts`), MCP Apps (`src/mcp-app.ts`), Harness API, wake/nudge routing, remote link client, and the `open-artifacts agents` engine (`src/agent-apps/`, see below). |
| `packages/shell` | Global frame around every artifact (title bar, Share/Export panels, comments/history triggers, "Send to agent"), the library page the daemon serves at `/` (`src/home/library/`), and the older home bundle (`src/home/`), which only sites serve now. |
| `packages/runtime` | `window.openartifacts` capability API exposed to editor pages (files, uploads, user session, agent channel, presence, downloads, history). |
| `packages/type-server` | Local per-type HTTP/WebSocket server and `cli.mjs` entrypoint copied into `artifact-types/<type>/scripts/`. |
| `packages/server-sdk` | Shared server primitives and frame-host support used by `type-server` and hosts; sharing on the local network for both (`src/lan.ts`: the addresses listened on; `src/sharing.ts`: `LanSharing`, the links, guests and join pages); `./zip` (`src/zip.ts`) is the one zip reader and writer (archives, type packages, imports: `checkZip`, `unpackZip`, `zipBytes`, `archiveEntries`), which the daemon uses too; `./chrome` (`src/chrome.ts`) reaches and ends a headless Chrome (the snapshot camera, doc PDFs, Motion stills); `src/capture.ts` is the page type's `capture` (frame-host's, for a page type only: `frame/capture-action.ts`), which mirrors a web page into the folder in headless Chrome (`withChromePage` in `src/snapshot.ts`) or offline from saved browser HTML (`captureSavedPage` with `html_file` + optional `collected_file`), runs `from-a-page.md`'s collector (`src/capture-scripts.ts`, a test keeps the two identical), classifies captured scripts (`app` vs `third_party`), and records `motion` clues and screenshot scroll offsets; `src/snapshot-look.ts` and `frame/snapshot-action.ts` power page snapshots (`scroll`, `screens`, `compare_capture`, `hovers`, `clicks`, `wait_ms`, `after_ms`, plus carry-over checks against `_agent/capture/capture.json`); a hosted site's core answers `unsupported`. |
| `packages/live-store` | Real-time JSON document sync store shared by `whiteboard`, `data`, and `motion`. |
| `packages/harness-kit` | The SDK an agent app builds its adapter on: `createHarness` (connect, start the newest compatible runtime, reconnect, sessions, tools, wakes, pages, `runtime.status()`/`runtime.update()`), `./embed` (Shell embedding in a renderer, no Node), `./testing` (a fake daemon that lists the real daemon's features). See `packages/harness-kit/README.md`. |
| `packages/library-page` | The Open Artifacts library page (list, filters, new, rename/pin/duplicate/delete, update panel, release notes, and the settings view: Models, Access & limits, Usage, Types, About) as a React component a host mounts. Hosts give it their routes and app through interfaces (`PageApi`, `PageHost`, `PageEnv`; `PageEnv.settings`, a `SettingsApi`, carries the settings view's calls; the optional `PageApi.importLink`, a copy of an artifact shared to the web or of a design canvas, slide deck, design system or page shared on claude.ai from its link through `artifacts.import`'s `{ url }`, turns on Import from link, its answer carrying the daemon's `notes` on what a copy left out (`ImportedArtifact`, made by `importedView`; the dialog says them before the copy opens) and its errors the daemon's code as `RouteError`), map its `--oa-page-*` tokens, and set `theme`/`platform` on its root. `./library` is the DOM-free half (route shapes, changelog parsing, the settings view's route table `SETTINGS_ROUTES` and `settingsRouteOf`); `./settings` is the settings view's DOM-free logic. Private, bundled into the DSH plugin's `lib/client.js`, into Open Artifacts Desktop's window page (its home tab, with `searchButton` off, `typeGroups` for the blank and agent groups of its New menu, and `settingsSections` adding its own sections), and into the daemon's library page (`packages/shell/src/home/library/`, with `createSession` off; served at `/` and at `/_open-artifacts/home/library/`, which MCP Apps views such as Antigravity's sidebar frame). See `packages/library-page/README.md`. |
| `packages/model-gateway` | The model gateway behind the page capability `sample` and the editor runtime's `sample`: the key-source providers (`models.json`), the command-line sources (`cliSources()`, a profile's `generate`), the round loop with page tools (sent as tools, or described in text), the framing around the page's prompt, the limits and the answer cache. The daemon runs it; on a site the Shell runs its browser-safe pieces with the viewer's key. Private; `./testing` holds fake providers. |
| `packages/media-providers` | `@openartifactsai/media-providers`: the media gateway's built-in command source (`src/bin.ts`, built to `dist/media-providers/media.mjs`; `npm run build -- --only media`): `describe`, `run` and `providers` (its catalog) for the vendors it knows (`openai`, `elevenlabs`, `gemini`, and `speech-sdk`, which installs the Speech SDK library with npm on first use). The only vendor code of media: the daemon runs it as it runs any command source; its browser build (`src/browser.ts`, `browser-build.mjs`, no Node modules) is what a site's Shell calls vendors with. Desktop carries it in its runtime; a command-line install downloads it from the npm registry on first use (`packages/daemon/src/media/package.ts`). |

### Artifact type packages

| Type | Packages |
| --- | --- |
| Slides | `packages/slides-core`, `packages/slides-editor` |
| Design | `packages/design-core`, `packages/design-editor`, `packages/dc` (`.dc.html` format & `support.js` runtime) |
| Design System | `packages/design-system-core`, `packages/design-system-editor` (a folder of `src/` holds one feature, its view, state and rules together; `test/layers.test.ts` keeps the rules free of React, the stores and the host) |
| Whiteboard | `packages/whiteboard-core`, `packages/whiteboard-editor` |
| Sheets | `packages/sheets-core`, `packages/sheets-editor` |
| Data | `packages/data-core`, `packages/data-editor` |
| Docs | `packages/docs-core`, `packages/docs-editor` (its second page, `draw.html`, is where an export's diagrams and formulas are drawn: by the computer's Chrome for `packages/type-server/src/docs/draw.ts`, or in a hidden frame of the editor where the host has none) |
| Motion | `packages/motion-core`, `packages/motion-stage`, `packages/motion-audio`, `packages/motion-export`, `packages/motion-editor` (`motion-core`'s `./film-store` entry, the store's names, shapes, limits and split, is what the daemon reads a film's source ZIP with; its `./ink` entry, how a drawing on a comment is read into marks, is shared with `slides-editor` and `whiteboard-editor`). Core reads timed cards. The stage draws them in the player and in `motion-tools.html`, which carries the fonts for offline stills. |

### Shared UI, canvas, export & WASM

| Package / Crate | Responsibility |
| --- | --- |
| `packages/ui` | Shared UI primitives (Base UI + Tailwind CSS), the browser-style `TabStrip` among them; `theme.css` holds the tokens alone for an app that builds only the utilities it uses. |
| `packages/editor-kit` | Shared editor controllers & React views (comments, version history, presence, find, merge, Shell bridge). See `packages/editor-kit/README.md`. |
| `packages/export-kit` | Browser-side export helpers shared by the Slides, Design, Whiteboard and Data editors: DOM capture to pictures and SVG, a rendered document's pages as pictures, measuring and paginating a long document for a PDF, its text layer, font embedding. |
| `packages/canvas-engine` | Shared WebGL2 infinite canvas rendering engine. |
| `crates/open-artifacts-canvas` → `packages/wasm-canvas` | Rust/WASM canvas engine core. |
| `crates/open-artifacts-export` → `packages/wasm-export` | Rust/WASM binary exporters (e.g., PPTX/XLSX/PDF helpers). |
| `crates/open-artifacts-wb-geom` → `packages/wasm-wb-geom` | Rust/WASM whiteboard geometry, routing, brush sampling, ink coverage, paper textures and pigment diffusion. The editor and its workers use the same embedded module for live strokes, saved drawings and image export. |
| `crates/open-artifacts-data-rules` → `packages/wasm-data-rules` | Rust/WASM data filter & parameter validation rules. |
| `crates/open-artifacts-sheets` → `packages/wasm-sheets` | Rust/WASM spreadsheet formula parser & calculation engine. |
| `crates/open-artifacts-motion` → `packages/wasm-motion` | Rust/WASM motion encoding (GIF/MOV) and flash-safety analysis. |

### Self-hosting & plugins

| Path | Responsibility |
| --- | --- |
| `packages/host` | Node.js self-hosted site server (`packages/host/README.md`). Remote MCP reads built-in type guides from `artifact-types/<type>/reference/`, included in the Docker image by `deploy/docker/stage.sh`. |
| `packages/host-cloudflare` | Cloudflare Workers + D1 + Durable Objects site (`deploy/cloudflare/README.md`). The site Worker is bundled from `src/worker.ts`, or from the file `OA_WORKER_ENTRY` names at build time ([What the build does](../../deploy/cloudflare/README.md#what-the-build-does)). |
| `packages/host-plugin` | Plugin contract for custom auth, permissions, policy rules, webhooks, and invite emails (`packages/host-plugin/README.md`). |
| `plugins/` | `scripts/package-plugins.sh` packages each prebuilt folder with its matching marketplace catalog in a separate release ZIP. Per-agent-app bundles (MCP stdio bridge, hooks, monitors/extensions, skill), the full adapters on `harness-kit` published to npm (`dsh/`, `pi/`, `omp/`, `opencode/`: `*-open-artifacts`), `doubao/`, a light-skill plugin for Doubao Work (a SKILL.md and a launcher, `src/launch.ts`, that runs the runtime of the computer and downloads the plugin's version the first time; no hooks, MCP or runtime; built as `open-artifacts-doubao.zip`), `grok-bot/`, a skill for Grok Bot whose Bots run `@openartifactsai/cli` with npx on the person's computer (no launcher; the command line is the profile's `cli`; built as `open-artifacts-grok-bot.zip`), `minimax/`, a light plugin for MiniMax Code (MiniMax's own manifest, `.minimax-plugin/plugin.json`, an MCP server and three hooks that all run the same kind of launcher, `src/launch.ts` on the shared `packages/daemon/src/light-launcher.ts`, and the skill as it is; no runtime), and `orca/`, an Orca app plugin (a trusted worker on `harness-kit` that attaches the agents in Orca's terminals, opens pages in Orca's browser and starts an idle agent's turn by typing one fixed line; a components panel). See `plugins/README.md`. |
| `examples/` | Runnable agent-app integrations (`harness-node`, `harness-electron`, `harness-stdio`, `host-app`), host plugins, and `blog-endpoint`, a blog that docs can be sent to. See `examples/README.md`. |

#### OpenCode Desktop

OpenCode 2 runs the server plugin in `plugins/opencode/src/`. Desktop 2.6.4+ loads its `./gui-experimental`
export, `gui/plugin.toml` (contract 1.22). The window script `gui/init.js` uses `server-rpc` for calls to the
plugin and `embeds` for the local session's side browser on macOS, Windows and Linux.

The server advertises `caps.open` without an embed. A window calls `state` at startup and every minute.
If a window has checked in within three minutes, `src/open.ts` turns the daemon's `host.open` into an `open`
event. Only the window with the local session's tab should respond. It focuses the tab, checks whether the
browser can open the page and replies with `opened`. The profile's `open: "browser"` applies if no window has
checked in recently, the window reports failure or no answer arrives within eight seconds.

#### The shapes of a page's records (`db.records`)

A declaration may say what the records of a collection hold (`capabilities.db.records`, read by
`compileRecordShapes` in `packages/protocol/src/db-records.ts`). `FrameCore` keeps the shapes, and the agent's write
action (`open-artifacts.db.write`, behind `ArtifactData` on this computer and on a host) passes `recordProblem` to
`writeDb` as its `documentProblem` with `everyProblem`, so every record of a batch that does not fit is named and
nothing is written. The page's own writes (`db` capability calls) are not checked. `types check` reports a shape
that does not read (`db_records_invalid`).

#### An instance of its own (`--sandbox`)

`open-artifacts --sandbox <dir> [--types <dir>] <command> …` (`packages/daemon/src/sandbox.ts`, read at the top of
`executeCli`) runs any command against an instance kept whole in `<dir>`: it sets `OPEN_ARTIFACTS_HOME`
(`<dir>/home`), `OPEN_ARTIFACTS_TYPE_SERVER_HOME` (`<dir>/type-servers`), `OPEN_ARTIFACTS_HOME_WORKSPACE`
(`<dir>/workspace`) and `OPEN_ARTIFACTS_USER_TYPES` (`--types`, else `<dir>/types`), takes out
`OPEN_ARTIFACTS_INSTALLED_TYPES` and `OPEN_ARTIFACTS_EXTRA_TYPES`, and turns off the browser, the desktop app and the
statistics. The flag wins over the same variables in the environment, and a daemon the command starts inherits them.

#### The `agents` command

`open-artifacts agents …` (`packages/daemon/src/agent-apps/`, wired in `src/bin/open-artifacts.ts`) finds the agent apps on a
computer, reports the Open Artifacts plugin in each, and installs, updates, removes and migrates it; Desktop's **Agent
plugins** page (its sidebar's row, the app menu's Agent Plugins…) is a UI over the same engine and shows `--json` output.

- **Contract** (`contract.ts`): `AgentsReport` / `AgentAppStatus` (state `absent | current | outdated | newer | legacy |
  broken | dev`, source, method `cli | copy | guide`, offered actions), `AgentsActionResult`, `AgentGuide`, and every sentence
  a person reads as a code with arguments (`AGENT_CODES`; the command line words them in English, Desktop in its own). The
  skill's places: each `SkillInstall` has its `~` path (`display`) and, in a project, its `project` (folder and skills
  folder); each `AgentSkillTarget` names its agent (`title`) and the copy in it (`skill`, an index in `skills`);
  `skillUpdates` counts the copies older than the carried version. A field is only ever added.
- **Engine** (`engine.ts`): `list` only reads files (the only programs it starts are the login shell that prints its PATH,
  `node --version`, and a driver's `programIssue`, OpenCode's `opencode --version` and, for a development build, `opencode plugin --help`); an action checks what is offered, whether the plugin came from elsewhere (`needs_replace`, `--replace`)
  and whether the daemon runs from a folder it changes (`daemon_in_use`, `--restart-daemon`: stop, change, start), runs the
  driver's steps (`StepIo`: the app's command line, another program, and the engine's own folder swaps, each a labelled
  step), finds the app again (that, not exit codes, decides `ok`; a `recorded` app, whose files do not say, is found
  through the ledger record the action writes), and rolls the folders (and that record) back when it did not work. A
  step's own check turns what the app said into the engine's error (`sign_in_first`, `app_signed_out`, `app_not_running`,
  `needs_approval` with the fingerprint, which `--approve` passes back: `ActionOptions.approve`; `doubao_sign_in`,
  `doubao_refused`; `kimi_refused`, `kimi_installed_elsewhere`). A step's `RunOptions.redact` takes a secret out of its command and output before they are shown
  or kept. Changing subcommands in agent sessions require full access (`PersonAct` `agent-plugin`,
  `agent-skill`; `prepare` and `--approve` included); `list`, `guide` and `skill list` are allowed. The one exception
  (`agentMayChangePlugin` in `agent-session.ts`, the `PluginAct` the command passes to `personOnlyRefusal`): a session
  of harness `doubao` may run a plain `agents install doubao` or `agents update doubao` (no `--replace`,
  `--restart-daemon` or `--approve`; not `update --all`), which the guide's prompt asks Doubao's agent to run.
- **Drivers** (`drivers/`): `cli` apps run the app's own command line. Claude Code, Codex, Copilot CLI, Grok Build and
  WorkBuddy run their plugin commands against a marketplace-shaped folder, `<home>/agent-plugins/` (assembled by `files.ts`, recorded
  in `installs.json`, `ledger.ts`, which changes it only under `installs.json.lock`, an exclusive file that holds the
  writer's pid, waited for up to 10 s and taken over once its process is gone or it is 30 s old, so actions that run
  side by side keep each other's records); WorkBuddy's command line is the one inside its `.app`
  (`Contents/Resources/app.asar.unpacked/cli/bin/codebuddy`, macOS only; elsewhere it is given steps), run with
  `CODEBUDDY_FORCE_LITE_WB_BUNDLE=1` and `CODEBUDDY_CONFIG_DIR=~/.workbuddy-ai` (`plugin marketplace add`,
  `plugin install … --scope user`, `plugin update`), and its plugin is read as Claude Code's is, from `~/.workbuddy-ai`
  (`plugins/installed_plugins.json`, `plugins/known_marketplaces.json`, `settings.json`'s `enabledPlugins`); Hermes gets a link `~/.hermes/plugins/open-artifacts` to `<home>/agent-plugins/hermes`
  (`linkFolder`), its skill rendered by the runtime in that folder (`node … skill install --harness hermes --form entry`), then `hermes
  plugins enable` and `config set`; Devin runs `devin plugins install --local -y <home>/agent-plugins/devin` and is
  `recorded`; Pi (`pi install npm:…@<version>`), OMP (`omp plugin install …@<version>`), OpenCode (`drivers/opencode.ts`:
  `opencode plugin add opencode-open-artifacts@<version>`; `plugin add` of another version adds a second entry to
  `plugins`, so an update or a repair first runs `opencode plugin remove <spec>` for every entry of the package, and an
  uninstall only that; the command line is OpenCode Desktop's own on macOS, the newest
  `~/Library/Application Support/ai.opencode.desktop/cli/<version>-<arch>/opencode-cli`, looked at before PATH
  (`programPlaces`, `programPlacesFirst`), else `opencode`; `AgentDriver.programIssue` runs `opencode --version` once
  the command line is found, and below 2 gives the note `opencode-needs-v2` and no actions; the plugin is read from
  `plugins` in the first of `opencode.json`, `opencode.jsonc`, `.opencode/opencode.json(c)` in `$OPENCODE_CONFIG_DIR`,
  else `$XDG_CONFIG_HOME/opencode`, else `~/.config/opencode` (`readJsoncFile`), its version from OpenCode's npm cache,
  `$XDG_CACHE_HOME/opencode/npm/opencode-open-artifacts@<spec>/<n>/node_modules/…` (else `~/.cache/opencode/…`), or the
  entry's pinned version until OpenCode fetched it, a path entry being `dev`; next step `opencode-reload`), DeepSeek Harness (`dsh plugin
  --profile <p> add …@<version>`: the `dsh` inside its `.app`, which alone may change the `desktop` profile, the app open
  or not, else npm's `dsh` on PATH and its `web` profile; a driver's next step with arguments comes from `StepIo.next`) and Orca (the `orca` inside its `.app`,
  `plugin install openartifactsai/open-artifacts-orca@v<version>`, which only the running app does: when `orca status
  --json`, asked once per action and not a step, says it is not running, the step `step-app-open` runs `orca open
  --json` (`open -g`, at most 15 s; its failure is tolerated and the install then says `app_not_running`); approval by
  fingerprint) install from
  npm or the repository, pinned to the carried version (`AgentDriver.installs` is the source that counts as theirs). These
  also offer `guide` after their actions (`byHand`). For `copy` apps (Cursor, Antigravity, MiniMax Code, Trae, Gemini),
  the engine puts the plugin folder and `.open-artifacts-install.json` at the driver's target. An optional
  `CopyTarget.prepareRegistration` checks for approval before copying files and returns a function to add or
  remove the registration after the folder swap. A failed registration restores the previous folder. That function may
  return a `FolderSwap` of its own, which is then put back or committed with the folder, and `registrationStep` names
  its steps.
  MiniMax Code (`drivers/minimax.ts`, found by
  `MiniMax Code.app` or its data folder) loads every folder of `<data>/plugins/`, dot folders too, and one plugin of a
  name, so its driver passes `aside` (`CopyTarget.aside`): the new folder is built, and the old one set aside, in
  `<data>` beside `plugins/`. `<data>` is `$MINIMAX_DATA_DIR`, else `$MAVIS_DATA_DIR`, else `config.localRuntimeDataParentDir`
  of the desktop app's store (`MiniMax Agent/minimax-agent-config.json`, then `MiniMax/minimax-agent-cn-config.json`,
  in Electron's `userData`) followed by `/.minimax`, else `~/.minimax`. Its notes: `minimax-name-taken` for another
  folder there whose first manifest MiniMax Code reads (`plugin.json`, `.minimax-plugin/plugin.json`,
  `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json`) names `open-artifacts`, and `minimax-link-skipped` when
  ours is a link, which MiniMax Code never loads; its next step `minimax-new-session`.
  Trae (`drivers/trae.ts`, found by `Trae.app` or `~/.trae`; not the China edition) loads
  `~/.trae/plugins/<marketplace>/<plugin>/<any folder>/`, the newest version of several, and takes the marketplace
  `local` unregistered. The plugin goes in `local/open-artifacts/current` (`CopyTarget.inside`), built and set aside in
  `~/.trae`. Its registration is three hooks in `~/.trae/hooks.json` (Trae drops a plugin's own): read before anything
  changes (`trae_hooks_unreadable`), merged with the person's, written through a link, put back with the folder, and
  taken out by an uninstall. Notes `trae-hooks-missing` and `trae-other-copy`; next step `trae-new-window`.
  The Gemini app (`drivers/gemini.ts`) is a macOS `copy` app with `byHand`, found by `Gemini.app` or
  `~/Library/Application Support/com.google.GeminiMacOS`. Its local MCP connector runs
  `/bin/sh <home>/gemini/open-artifacts/mcp.sh`, which finds Node.js 22.18+ or Open Artifacts Desktop’s executable
  (`ELECTRON_RUN_AS_NODE`) and runs the light launcher. Detection reads Gemini’s existing Core Data store
  (`Data/custom-local-mcp-servers.store`, table `ZPERSISTENTCUSTOMLOCALMCPSERVER`) with `node:sqlite` in read-only
  mode. Detection checks the launcher files, the exact command, file and network access, and cached tools with
  input schemas. Missing parts make the install `broken`. Granting access requires explicit approval
  (`needs_approval`, `--approve`) tied to the command, version and requested permissions.
  `drivers/gemini-store.ts` uses macOS Core Data through JavaScript for Automation. It checks model compatibility
  before saving a transaction, including the server's tool definitions and Core Data history. The driver never
  creates or migrates a store. Uninstall removes the launcher folder and only non-bundled records whose command
  exactly matches the launcher. Quit and reopen Gemini to see the change in **Customize → Connectors → Custom apps**.
  ZCode is the `guide` app, given steps only (it has no
  command line for plugins), detected and never reported. Grok Bot (`drivers/grok-bot.ts`) is one too: private skills are kept
  with the person's account, so the plugin is never reported, and its guide gives the message to send a Bot:
  `guide-grok-bot-send` (`GROK_BOT_PATH_PROMPT`, one line) names the ZIP, which the Bot copies, and is left out when the ZIP
  is not really under the home folder, all a Bot copies from; `guide-grok-bot-prompt` (`GROK_BOT_PROMPT`) goes with the ZIP
  attached. Desktop has its own words for both, and its Install or Update (`AgentApps.send`) runs `prepare` and opens
  `grokbot://app/v1/prompt?text=<the first message>`, the one link to another app it opens (`appLinkTarget`). Doubao Work (`drivers/doubao.ts`, macOS only,
  `detection-other-system` elsewhere) is a `cli` app whose command line is not the app's own: `AgentDriver.tool` (`dbx`,
  Doubao's developer command line) is looked for only once the app is found, as `dbx` (`OPEN_ARTIFACTS_DBX_BIN`; one
  named and missing turns npx off too), else the `npx` beside a `node` of 22.13.0 or later (`node --version`, once per
  context; on Windows `node node_modules/npm/bin/npx-cli.js`, else `npx.cmd`) run as `npx -y @doubao-dev/cli@1`, the
  prefix in `Inspection.cliArgs`. Its `install` and `update` are one flow (`installUpdates`: install is offered for a
  broken plugin, and after an upload no task has loaded yet; there is no `uninstall`, `repair` or `remove-legacy`,
  `CliSteps` leaving them out): `dbx auth status`; signed out, `dbx auth login --complete <device code>` with the code
  an earlier run saved (`<home>/agent-plugins/.doubao-sign-in.json`, mode 0600, at most 600 s old, deleted whatever
  happens), else `dbx auth login --begin`, the code saved and `doubao_sign_in {url, code}` thrown (the URL must be
  `https://open.doubao.com/…`; the device code is redacted from every step and never printed); `dbx list --source
  personal --type plugin --json`, keeping display name `Open Artifacts`; in a temporary folder
  (`<home>/agent-plugins/.doubao-upload-*`, always removed) each one is pulled and its `plugin.json` must name
  `open-artifacts`, then only `project.json`, `.dbx` and `.gitignore` are kept and the carried
  `vendor/agent-plugins/doubao/` copied in (a new `project.json`, `PERSONAL` plugin, when none was found); `dbx upload`
  (`资源 ID：<id>，版本：<version>`; a non-zero exit is `doubao_refused` with what dbx printed) and `dbx status --json`,
  which must be bound, not dirty and at that version. `StepIo.record` gives the ledger record (`LedgerApp.resource
  {id, version}`, the path the first profile's `.user_skills/open-artifacts`). The plugin is reported from the skill
  Doubao Work copies out of it,
  `~/Library/Application Support/DoubaoWork/<profile>/.doubaowork/agent_mode/workspace/.user_skills/open-artifacts/SKILL.md`
  (`metadata.generated-by`), the only file read in its folders; a record newer than that skill counts as `current`
  with `FoundPlugin.pending` and the note `doubao-upload-pending` until a task loads it. Its guide starts with
  `guide-use-install` (when dbx is found) and `guide-doubao-prompt`, whose `command` is the message to paste into a
  Doubao task and whose `args.command` the command in it (this runtime's `node "<runtime>/scripts/open-artifacts.mjs"
  agents install doubao`), so Desktop can word it in its own language (`DOUBAO_PROMPT` is the English). Kimi Work
  (`drivers/kimi.ts`, macOS only, `detection-other-system` elsewhere) is a `cli` app whose command line is the one
  inside its `.app`, `Contents/Resources/resources/daimon-bundle/bin/kimi-daimon` (a `kimi` on PATH is Kimi Code's own;
  `OPEN_ARTIFACTS_KIMI_BIN` names another), run with `DAIMON_BUNDLE_NODE_BIN` set to the Node.js the app carries,
  `…/resources/runtime/node` (`programEnv`). Its `install` and `update` are one flow (`installUpdates`; no `uninstall`,
  `repair` or `remove-legacy`: Kimi Work has no command that removes a plugin, and its guide says how in the app,
  `guide-kimi-remove`): `kimi-plugin register-personal <home>/agent-plugins/kimi --share-dir <share> --json` registers
  the managed folder in Kimi Work's Personal plugins without installing it (no sign-in; the app need not run;
  `{"ok": true}`, else `kimi_refused` with Kimi's `error`), refused before it runs with `kimi_installed_elsewhere` while
  Kimi Work has the plugin installed with no registration. `<share>` is `$KIMI_SHARE_DIR`, else the `shareDir` of
  `~/Library/Application Support/kimi-desktop/daimon-storage.json`, else `daimon-share` beside it. The person then
  installs or updates it with a click in Plugins → Personal (next steps `kimi-install-in-app`, `kimi-update-in-app`):
  Kimi Work reads the registered folder's version each time it lists its plugins, so the folder `agents update`
  assembles again is what it offers. Detection reads `<share>/daimon/plugin-market/personal/open-artifacts.json`
  (`sourcePath`, `pluginVersion`; `managed` when it is the managed folder) and
  `<share>/daimon/runtime/kimi-code/home/plugins/installed.json` (the copy, `root`, whose `kimi.plugin.json` gives the
  version, and `enabled`); a registered version not installed yet is reported at that version with
  `FoundPlugin.pending` and the note `kimi-install-pending` or `kimi-update-pending`, and an install with no
  registration gets `kimi-installed-elsewhere`. Hermes, Devin,
  ZCode, WorkBuddy, Doubao Work, Kimi Work and Grok Bot are also given `agents prepare <app>`, which assembles the folder the steps by hand
  use in `<home>/agent-plugins/<app>/`; for Doubao Work (`prepare.zip`) that folder holds only the ZIP to upload,
  `open-artifacts-doubao.zip`, written by `writeDoubaoZip` from the carried wrapper, and for Grok Bot
  `open-artifacts-grok-bot.zip` (`writeGrokBotZip`). It is offered while the app is
  found, the plugin is not installed and what was prepared is missing, older or broken; for a ZIP app whatever the
  plugin's state (`AgentAppStatus.prepared` says where it is and its state). A link to a folder elsewhere (`dev`) is
  never changed. Gemini’s local connector gets full file access only with the person’s approval.
- **Plugin files**: the engine installs the plugin the runtime carries, with no download. The skill (and so the npm package
  `@openartifactsai/cli`, Desktop's runtime and every plugin's copy of the skill) carries `vendor/agent-plugins/<name>/`
  (each plugin's own files without the skill) and `vendor/agent-plugins/marketplace/`, written by `scripts/plugin-wrappers.mjs`,
  which `build-plugins.mjs` uses too, so an assembled plugin is `dist/plugins/<name>/` byte for byte. A plugin carries
  the skill in `skills/open-artifacts/`, but WorkBuddy's and Kimi Work's at its root (`SKILL_AT` there, the driver's
  `skillAt`, which `files.ts` assembles and reads the runtime version by; the launcher takes a skill folder holding
  plugin files, `kimi.plugin.json` among them, for the plugin): WorkBuddy loads every `SKILL.md` under a plugin's
  `skills/`, the type skills in `vendor/artifact-types/` too, and at the root only `SKILL.md`; Kimi Work takes the root
  `SKILL.md` as a plugin's only skill when its manifest names no `skills`. A `LIGHT_SKILL` plugin (`doubao`, `minimax`, `gemini`) is whole there: Doubao
  Work's carries its own light skill. `renderLightSkill` isolates both the OS home and the app home so the list includes
  only built-in types, even if the builder has installed private types. MiniMax Code and Gemini carry the skill’s `SKILL.md`
  and `reference/` with the launcher as `scripts/open-artifacts.mjs`. `minimax-package.ts` (`miniMaxPluginProblems`) holds the
  rules MiniMax Code loads a plugin by, which `build-plugins.mjs` and `build-skill.mjs` check both copies against.
- **Programs** (`programs.ts`, `context.ts`): a command line is found through `OPEN_ARTIFACTS_<PROGRAM>_BIN`, this process's
  PATH, the login shell's PATH, the usual places and the app's own bundle (only there for Orca, WorkBuddy and Kimi
  Work, `programInPlacesOnly`; there first for DeepSeek Harness, `programPlacesFirst`); on Windows `<program>.exe`, else
  `<program>.cmd`, in each folder, with Windows' own usual places (`%APPDATA%\npm`, `~\.local\bin`, pnpm, Bun, WinGet,
  Scoop, nvm-windows, `%ProgramFiles%\nodejs`). A `.cmd` is never run through `cmd.exe`: `defaultExec` reads npm's (pnpm's,
  Yarn's) command shim (`shims.ts`) and spawns the Node.js script it wraps (with the shim's own `node.exe`, else the
  PATH's) or the `.exe`, so arguments reach the program as given; any other `.cmd` fails with a message naming
  `OPEN_ARTIFACTS_<PROGRAM>_BIN`. Test-only variables:
  `OPEN_ARTIFACTS_AGENTS_APP_DIRS`, `OPEN_ARTIFACTS_AGENTS_BIN_DIRS`, `OPEN_ARTIFACTS_AGENTS_LOGIN_SHELL=off`,
  `OPEN_ARTIFACTS_AGENTS_RUNTIME`.
- **Skills** (`skills.ts`): `agents skill install --global [--dir]` (a whole copy; `~/.agents/skills` and each harness profile's
  `skillsDir`, a user-added profile's included) and `--project` (a whole copy too, by default; `--light` for a `SKILL.md` that runs
  the global copy through a `~` path, `SkillPlace.light`; `--full` is still taken; the ledger keeps its project; each `--link <dir>` makes `<project>/<dir>/open-artifacts`
  a link to the copy, relative, or a junction on Windows (`files.ts` `linkFolder`), replacing a copy of the skill there
  and refusing anything else, the ledger keeping the links with the copy and the report giving the ones that lead to it
  as `SkillInstall.links`), `skill update` (a copy under the old name is written under the new one and the old folder
  removed; links stay), `skill remove` (the copy and its links; a link's path names its copy), and the MCP server entry
  `agents list` prints. Desktop installs a whole copy (`--full`, the default) into several projects, and updates every older copy
  (Update All), and every app's older plugin (Update all, the apps `agents update --all` updates), as a queue of these
  commands, one at a time.
- **Doctor** (`doctor.ts`): `doctor --harness <name>` has a `harness-plugin` check that reads the same state and names the fix.

On Cloudflare, a room's event WebSockets use the Durable Object Hibernation API (`host-cloudflare/src/sockets.ts`): each
socket's attachment holds its page, session ref, role, accept time and presence; after a wake, `ArtifactRoom.enter()`
resumes every socket through the same `resolve`/`placeShell` check (expiry judged at the accept time), restores
presence, and re-reads the artifact's access when 30 s (`REVALIDATE_MS`) have passed. Event streams and
published-type checks still hold an object in memory. Access changes for many artifacts (`AppServices.refreshAccessMany`)
go to the site hub (`hub.ts`), which queues only rooms that reported a page open (`oa_live_rooms`) in
`oa_refresh_queue` and refreshes them from its alarm, 40 per alarm, retried with backoff for about a minute.

The hub hibernates with people connected: a daemon's `link.events` and the pages' `open-artifacts.events` are also
served as hibernatable WebSockets (`host-cloudflare/src/hub-sockets.ts`), offered by `link.hello`
(`features.eventSocket`) and the pages' boot (`cloud.eventSocket`). Both transports run the same core code
(`LinkDelivery` in `host/src/core/link/delivery.ts`, `LibraryFeed` in `core/app/stream.ts`); the clients
(`daemon/src/link-socket.ts`, `shell/src/lib/socket-source.ts`) go back to the stream where no socket gets through. The
Node host serves only the stream. What the rooms told the hub is in `oa_hub_rooms`, so anything new the hub must
remember goes to its SQLite or a socket's attachment, never only to a field.

### Desktop app

`apps/desktop/` is Open Artifacts Desktop, an Electron app with no agent: a sidebar, a tab bar, the library page as
its home tab (its settings view too), one view per artifact tab, a service panel, runtime updates and a site switcher.
It is a Harness API host like the examples, built on `@openartifactsai/harness-kit`:

- **Source development**: root `npm run desktop` (`scripts/dev-desktop.mjs`) builds the local runtime/skill and app
  before every launch. `apps/desktop/vite.config.ts` serves `renderer/dev.html` on loopback for React Fast Refresh and
  CSS hot updates, using Desktop's React for shared components too. Only unpackaged apps accept
  `OA_DESKTOP_RENDERER_URL`, restricted to `http://127.0.0.1:<port>/dev.html`; IPC accepts only that exact main-frame
  page. Packaged apps always load the built file with its production CSP. The runner watches authored inputs, ignores
  generated output and serializes rebuilds. It never restarts Electron by itself (a restart takes the focus): runtime
  rebuilds are put in while the app runs, over process IPC (`desktop:dev:runtime:stop`, which a tab with unsaved work
  answers `held`, then `desktop:dev:runtime:start`: the service panel's stop and start, after which the tabs reload);
  main/preload changes wait for `r` typed in the launcher's terminal, which asks Electron to quit over process IPC
  through the unsaved-work guard and launches it again. The daemon is stopped before its carried files are replaced; an explicit `daemon.bin` and bundled
  update policy plus the development profile's version pin keep the run on this checkout. The gitignored `.desktop-dev/` profile and port 4890 are defaults
  (a guarded profile also gives its daemon `OPEN_ARTIFACTS_HOME_WORKSPACE=<home>-workspace`, `profile.workspace`, so
  its artifacts never land in the person's `~/OpenArtifacts`);
  the launcher owns its profile through a lock and cleans up Vite and its development daemon on exit.
- **Runtime**: it carries the built `skills/open-artifacts` as `resources/runtime` (`apps/desktop/scripts/build-runtime.ts`),
  with the media providers in `resources/runtime/media-providers/` (from `dist/media-providers/`, found by the daemon
  beside its vendor folder), and registers it with the kit (`runtime: { dir, version, update: 'prompt' }`); the kit starts the daemon with the
  app's executable and `ELECTRON_RUN_AS_NODE=1`, detached, so no Node.js is installed and the daemon outlives the app.
  Under Electron the daemon runs type servers as processes (`nodeChildren` mode `process`, reason `electron`).
- **Connection**: `createHarness({ harness: 'open-artifacts-desktop', embed: { mode: 'view', remote: 'deny' } })`, no
  session and no wake. Each tab asks `harness.view(url)` for a one-time view ticket and loads the Shell's `/a/<id>` in a
  sandboxed `WebContentsView` (no Node, no preload, its own partition); host messages go through the daemon
  (`embedArtifact` with a transport over `shellCommand` and the `shell` events). The token stays in the main process.
- **Navigation**: a view shows only the daemon's origin and the origins `embed.origins` lists (refreshed on
  `embed/origins`); another artifact's `/a/<id>` (Duplicate, Copy as) opens a tab, `/` goes to the first tab, the web
  goes to the system browser (`external.ts`: only http(s), the userinfo dropped), new windows are denied (the window's own
  page, the library, sends its `target="_blank"` links the same way); subframes
  are checked at `will-frame-navigate` and again at each `will-redirect` (allowed origins, plus the video players a
  slide frames, `VIDEO_PLAYERS` in `navigation.ts`, and the frames inside one). Permissions are denied except
  `clipboard-sanitized-write` and `fullscreen`. A page in HTML full screen (a deck's Present → Full screen) takes the
  window to full screen and its view is laid over the whole window (`followHtmlFullScreen` in `artifact-view.ts`); it
  leaves full screen when the window does or another tab comes forward.
- **Reconnect**: when the daemon goes away the views stay and the bar says it is reconnecting; the kit's reconnect
  runs `ensureDaemon`, so a daemon that was stopped (not only restarted) is started again while the app runs. Once
  connected, each tab without unsaved work is loaded again with a new view (the view's key and the type servers' ports
  belong to the old daemon); a tab with unsaved work is kept as it was and marked for the person to reload (their
  Reload asks first, then lets the page's `beforeunload` go: that work can no longer be saved).
- **Unsaved work** (`apps/desktop/src/main.ts`, on the Shell's `saved` report through `embedArtifact`'s `onSaved`):
  a tab's close (the bar, ⌘W, the Shell's `close`) and the quit (⌘Q, the window's close: `close` and `before-quit` are
  held) wait up to 3 s for the save, then ask in the window's page (`state.ask`, answered over `desktop:answer`; the
  view is hidden meanwhile). A tab with `saved` null is never asked about.
- **Single instance and links** (`apps/desktop/src/links.ts`): `app.requestSingleInstanceLock` on the userData folder
  (so per home in development and test runs); a second start's arguments come as `second-instance`'s
  `additionalData`. `open-artifacts://artifact/<id>` is the only link taken (start arguments, `open-url` queued before
  ready, second starts; `open-artifact://artifact/<id>`, of before the rename, too). The app never registers the
  scheme; a package declares both in `Info.plist` only with `OA_DESKTOP_URL_SCHEME=1`
  (`apps/desktop/scripts/info-plist.ts`).
- **Names of before the rename** (`apps/desktop/src/legacy.ts`, the only place they are spelled): an app updated in
  place from Open Artifact 0.19.x renames `~/Library/Application Support/Open Artifact` to `Open Artifacts` before the
  single-instance lock (a link left at the old path; the old folder kept while an app of before runs in it or the
  rename fails), keeps the keychain item "Open Artifact Safe Storage" for a session folder made before
  (`safe-storage.json`), renames the `persist:open-artifact-*` partitions, and reads `~/Applications/Open Artifact Apps`
  beside the install folder of now (its apps stay there). Each desktop release carries the update files 0.19.x apps
  read (`desktop-updates-darwin-arm64.json`, `Open-Artifact-<version>-darwin-arm64.zip`).
- **Missing folders**: the Library API's `ArtifactView.folderMissing` (true when the record's `root` is not on disk;
  additive, optional) marks an artifact whose folder went away outside the app. Its tab loads no Shell and offers
  Relocate… (`artifacts.relocate`) and Remove from Library (`artifacts.delete`, which forgets the record only).
- **Service and updates** (`apps/desktop/src/service.ts`, `runtime.ts`): the person's restart, stop and start are
  the kit's `daemon.restart()`, `daemon.stop()` (no reconnecting until `daemon.start()`; `daemon.json` is read every
  1.5 s so a daemon another app started is shown, with Connect) and `daemon.start()`; the apps and editors come from
  the Library API's `harnesses` and `types.servers`, an editor's restart is `types.restart`. Runtime status and Update
  are `harness.runtime.status()`/`update()`; Check, the update policy setting (`runtime policy auto|prompt|bundled`)
  and `doctor` run the newest runtime's command line with the app's executable as Node. Every one runs in the main
  process; the page is sent display data picked field by field, never the token. The library's update offer is the
  shared `UpdatePanel` (`PageUpdates.restart` opens the service panel's restart question). Where the app updates itself,
  its own update is the one offered instead, with no panel (`PageUpdates.quiet`, `updatesWithApp` in `app-update.ts`),
  and the runtime is a part of it (below, with the releases). What the app reads of a runtime or runs from one
  comes from the newest one here (`newestRuntime` in `main.ts`), not from the one it carries.
- **Window page**: `apps/desktop/renderer/` is a React app (bundled by `apps/desktop/build.ts` into
  `out/renderer/`, with `PAGE_CSS` and `UPDATE_CSS` written to `page.css`, and the Tailwind utilities of the
  `packages/ui` components it uses, the tab bar's `TabStrip` and its menus, compiled with no reset from
  `renderer/src/ui.css` into `ui.css`) that draws the sidebar, the tab bar, the
  new dialog, the service panel and the
  shared `ArtifactsPage` of `packages/library-page`, whose settings view is Desktop's Settings (the sidebar's Settings
  opens it in the home tab; the app's own sections, General, Artifacts, Service & updates and Advanced, go around the
  shared ones through `settingsSections`, and its `PageEnv.settings` calls go over IPC as `library:settings`). The
  Agent plugins page is the app's own (`renderer/src/AgentApps.tsx`): the home tab shows it in place of that page, with
  the page's look, while the sidebar's Agent plugins row (or the app menu's Agent Plugins…) has it open; a result names
  the row it was asked from (`AgentResultView.row`, `section`), so the page shows it under that row, and `busy` names
  the row under way. For Doubao Work, a `doubao_sign_in` result shows the code and a button that opens the sign-in page
  (`link` `to: 'sign-in'`: the main process reads the URL back from that result's error, `signInOf`, and opens only
  `https://open.doubao.com`); the Steps dialog of a ZIP app has **Download the ZIP** (`zip`: `prepare` first when
  offered, then the ZIP copied into the downloads folder as `<name>-<version>.zip`, replacing one of that name, and
  shown; `AgentsView.zips`) and **Copy the Prompt** (the guide's prompt step in the app's own words,
  `agents.prompt.<id>`, else the engine's English). It talks to the main process only through the preload bridge
  (`window.desktop`); every `ipcMain` handler checks the sender is the window's own page. The page's `PageApi` calls
  go to the main process, which calls the Library API with the daemon's token (`apps/desktop/src/library.ts`, which
  checks ids, the fields of an update, and type ids) and forwards the kit's library events. A new artifact of a
  `BUILTIN_START.blank` type is created with `blank: true` (its editor opens); one of an agent type is created empty
  (the Shell's hand-over prompt). Thumbnails: the main process loads the type's preview page in a hidden offscreen
  window with its own partition and no permissions, waits until the artifact is drawn on it (`shownScript`; a page that
  never gets there gives no picture), takes the `captureRecipe` area as a JPEG, and the page saves it
  at its version (when one is taken and kept: `daemon/src/thumbnails.ts`); the page shows them through the `oa-thumbnail:` scheme, which the main process answers from the
  daemon. `<userData>/settings.json` keeps the sidebar's fold state, the look (`theme`: system/light/dark), the
  language (`locale`: system/en/zh-CN) and the folder for new artifacts (`artifactsFolder`), set over IPC
  (`desktop:setting`; a folder through the system's dialog). The look is `nativeTheme.themeSource`, so
  `prefers-color-scheme` switches at once in the app's page, every Shell page and every editor frame (the Shell's
  `host_hello.theme` follows `nativeTheme`). The language is Chromium's `--lang`, set before `ready`, so
  `navigator.language` (which the Shell and the editors read) is that language; a changed one takes effect when the
  app is opened again (`restartNeeded`). Sheets' own View-menu theme still comes before the app's look.
- **Menu bar** (`apps/desktop/src/menu.ts`): the macOS application menu, built from a template of named commands
  (New by type, Open Folder… as `artifacts.add`, Import… as `artifacts.import`, Import from Link… (the home tab's
  import dialog, which sends `{ url }` to `artifacts.import` over IPC as `library:import-link`), Show in Finder, Move To…, Close Tab,
  the Edit items sent to the view in front, Reload, the sidebar, zoom, full screen, previous and next tab, the logs,
  doctor) and built again when the language, the types or the tab in front change. The card's More menu
  (`cardActions` of the library page) and a sidebar row's right-click menu reach the same Show in Finder and Move To…
  (`apps/desktop/src/move.ts`: the app moves the folder, then `artifacts.relocate`; the folder goes back when the
  daemon refuses).
- **Where a page's export goes** (`packages/shell/src/shell/export-place.ts`, `cloud-provider.ts`): the page's
  `downloads.save` is the type server's (`_api/downloads` writes into the serving computer's `~/Downloads` and answers
  `savedTo`) unless the Shell swaps it for a browser download, which the grant says with `browser: true`: on a site
  always (`cloudProvider`), and in the owner's own Shell when its browser is on another device (`awayProvider`, set
  once at start by `savesInBrowser`). The daemon and a type server that serves its own Shell say what the rule needs in
  `ShellBoot.computer` (`shellComputer`: platform, `hasScreen`, `$OPEN_ARTIFACTS_DOWNLOADS`); the Shell adds its
  browser's system (`browserPlatform`), its host name, and whether it is an app's view (framed, or a view ticket:
  `holdsView`), where the folder stays. `e2e/shell-away-export.test.mjs`.
- **Downloads** (`apps/desktop/src/downloads.ts`, `notice.ts`): the views' partition saves to `~/Downloads` with no
  dialog (` (2)` when the name is taken), and cancels a download from anywhere the views may not show; an editor's
  export reaches the app as the Shell's `saved_file`. Both show a notice, a transparent `WebContentsView` of its own
  page above the tab's view, with Show in Finder.
- **Sites** (`apps/desktop/src/servers.ts`, `src/sites.ts`, `renderer/src/SiteSwitcher.tsx`, its logic
  `renderer/src/site-switcher.ts`): the site switcher in the home tab's heading names the default site (`GET sites`,
  the same answer as Settings → Sharing; "Only on this computer" when there is none). There is no current site: the
  library is always this computer's, and switching is choosing the default (`sites.default`; this network's row clears
  it). A site that is not signed in is signed in first (`sites.signin`, then `sites.add.wait`). Its "Add a site…" and
  File → Add Site… (the page command `add-site`) show the library page's `AddSiteDialog`; "Manage sites…" opens
  Settings → Sharing. Adding, signing in, the default site and removing are the `sites.*` routes, which the page calls
  through `library.settings`; the page reads `sites` when the panel opens, after each change, on focus and every 5 s
  while the window is on screen. The main process reads the daemon's `remotes` and `sites` every 3 s while connected,
  and at once when the page calls `window.desktop.sites.changed()`. Site tabs (`persist:open-artifacts-servers`, no
  preload, no daemon channel, never the token) may load only the remotes' addresses and the live address of each
  enabled site (https, or http on this computer). `window.desktop.sites.open(id)` reads `sites` again and opens that
  site's live address in a tab, or else its account page (or its address) in the system browser; this network, a
  turned-off site and an unknown id are refused, and the page never passes an address. A published artifact's `/a/<id>`
  (the daemon's redirect to its site) opens in such a tab too. For a sign-in that redirects off site,
  `guardSiteNavigation` delegates to `SiteAuth` (`apps/desktop/src/site-auth.ts`): it probes
  `GET /api/open-artifacts.auth.me` for `desktopSignInUrl`; when supported, it starts an ephemeral `127.0.0.1` callback
  server, opens `/auth/desktop` in the system browser with PKCE, and redeems the single-use code at
  `POST /auth/desktop/redeem` inside `persist:open-artifacts-servers` so the session cookie lands in Desktop and
  reloads waiting tabs; on older sites without `desktopSignInUrl`, it falls back to an isolated sandboxed sign-in
  popup window in `persist:open-artifacts-servers` (blocking daemon and local origins) and closes it once navigation
  returns to the site outside `/auth/*`. Other external links go straight to the
  browser. A site tab has no saved state or place and closes without asking. When the site cannot be reached, the same tab loads the
  local working copy (editable). An open local tab of an artifact that just got published (nothing unsaved) is loaded
  again so it shows the site's page. The library page's `PageEnv.openSite` (Desktop: `window.desktop.sites.open`) adds
  **Open site** to each site's menu in Settings → Sharing, and `PageEnv.sitesChanged` hears of each change made there.
- **Agents' artifacts in the app**: the settings switch "Open agents' artifacts in this app" is the daemon's
  `desktop.settings {openInDesktop}` (`settings.json`, off by default; refused from another origin or inside an
  agent's session). With it on, `HarnessHub.show`'s browser step (a harness whose profile says `open: "browser"`)
  goes first to the connected `open-artifacts-desktop` adapter's `host.open` (the app opens a tab: the kit's `open`
  callback); when the app is not connected, `DaemonOptions.launchDesktop` (default `systemLaunchDesktop`: `open
  open-artifacts://artifact/<id>` on macOS; `OPEN_ARTIFACTS_DESKTOP_LAUNCH=off` turns it off) starts it with the link;
  the browser when neither worked, or the running app declined. A host that shows the page itself (`host.open` of the
  caller) comes first and is unaffected. `Artifact open` answers `opened_in: "desktop"`; doctor's conformance open
  step warns on it. The launcher has unit tests only, no run on a real machine.
- **Profile**: a development build refuses the default home (and the one from before 0.23) and port 4800 and keeps Electron's folders under
  `<home>/desktop/`; so does a test-mode run of the packaged app. Test mode only: `--locale`, `--theme` (both before
  the settings), `--thumbnails`, `--offline` (every session's requests past this computer refused and listed).
- **Packaging** (`apps/desktop/scripts/package.ts`): a folder-form arm64 `.app`, the code in `app.asar`, the runtime
  in `Contents/Resources/runtime` (found through `process.resourcesPath`), `RunAsNode` left on, signed ad hoc.
- **Code packs** (macOS): the packaged app's entry is `out/boot.mjs` (`src/boot.ts`, with `src/code-state.ts` and nothing
  else of the repository). It imports the app's own `out/main.mjs`, or that of a newer signed bundle in `<userData>/code/`
  for the same `shell` (everything of the app but its code). `codesign` checks the bundle against the requirement in the
  app's `package.json` before every start. `state.json` beside it counts starts: a pack that throws, or does not come up in
  three, is marked bad and the app's own code runs. `src/code-pack.ts` is the app's side: `stage` puts a downloaded
  pack in place, `confirm` says that the running one works, `stepBack` leaves it until a runtime it can use is here. Its
  `current.version` is the version of the code that runs; Electron's `app.getVersion()` is that of the app around it. Windows,
  development runs and artifacts installed as apps always run their own code.
- **Artifacts installed as apps** (`apps/desktop/src/installed-apps.ts`, `installed-apps-macos.ts`,
  `artifact-app.ts`, `renderer/src/InstallAppDialog.tsx`): **Install as App…** in a card's More menu (the library
  page's `cardActions`), a sidebar row's and a tab's right-click menu and the File menu opens one dialog (unavailable,
  available, installing, installed, needs repair). An APFS clone of the packaged app in
  `~/Applications/Open Artifacts Apps/` (apps installed before the rename stay in `~/Applications/Open Artifact Apps/`,
  read beside it), with its own display name, bundle id and type icon and
  `Contents/Resources/artifact-app.json`, signed ad hoc on the outer package; records in `<home>/desktop/apps/`
  (`installing`, `installed`, `uninstalling`, `refreshing`), checked again at every start. Uninstall asks a running app
  to quit through its record (its pid in `running.json`; 15 s, then given up), then the package goes to the Trash,
  `defaults delete <bundle id>` clears its preferences' keys and its `<bundle id>.plist` is removed (Remove Record does
  the same; in test mode only inside the test's own `HOME`). Refresh and repair rebuild beside the old package and swap
  it in with the same install id, bundle id and path; the apps made by another desktop version are refreshed after the
  check at start. A package renamed inside the install folder is claimed (by the desktop app and by the app itself);
  one moved out is not. The build's entry is `src/start.ts`, which runs the single-artifact window when that file is
  there. That app connects as harness `open-artifacts-app`, starts the daemon with a desktop app's executable and
  runtime (the record's `templatePath`, another record's, then `/Applications` and `~/Applications`, never those two in
  test mode; its own when none is found), and hands other artifacts and the library to the desktop app; agents' opens
  go to the desktop app only. **The daemon in a package** (`apps/desktop/src/daemon-host.ts`): an app that started the
  daemon from its own package writes `<home>/desktop/daemon-host.json` (valid only while `daemon.json` names that live
  pid); with it, the daemon's entry in `runtimes.json` and its `runtime.status`, the desktop app restarts the daemon
  from its own runtime before an uninstall, refresh or repair moves that package (never while a tab holds unsaved work;
  otherwise nothing is moved and the answer says `daemonInUse`); the refresh at start skips such an app
  (`daemon-in-use`). Both apps restart at start a daemon that lives in an
  installed app's package that is gone (never one whose files are gone anywhere else).
  See `apps/desktop/README.md`.

Desktop sources, preloads, renderer pages, build scripts and tests are TypeScript, checked by the desktop’s own
strict `tsconfig.json`. `src/contracts.ts` defines the page bridges and IPC channel signatures; `src/ipc.ts` and
`src/ipc-client.ts` share them between handlers and preloads. Electron’s untyped transport is confined to those
adapters; sender checks and runtime input validation still run in the main process. Installed-app journals and
states have concrete interfaces and discriminated unions in `src/installed-app-types.ts`.

Desktop packaging (`apps/desktop/scripts/package.ts`) keeps local ad hoc builds and offers `--release` for Developer ID
signing and Apple notarization. `macos-distribution.ts` signs nested code inside out with hardened runtime and JIT
entitlements, staples the accepted app before ZIP creation, checks the extracted package, and separately signs,
notarizes and staples the DMG. `build-code-pack.ts` makes the code pack from the same `out/`, works out its two ids (`shell`,
and `codeId`, the code without its version) and has the built app's own checks take it; a release signs it with the app's
Developer ID and does not notarize it. `macos-ci-keychain.ts` isolates signing/notary secrets in a temporary keychain with a
real private-key signing probe and explicit cleanup. On Windows, `package.ts` packages x64 and `--release` makes a
portable ZIP and a Squirrel.Windows installer (`windows-distribution.ts`, unsigned); the app answers the installer's
`--squirrel-*` starts (shortcuts made or removed, then quit) before anything else (`src/squirrel.ts`). Desktop and
runtime versions agree in the repository, but a release may leave Desktop out: `scripts/desktop-changed.mjs` compares the app
with the newest `desktop-v*` tag's. `ci-windows.yml` checks selected Desktop release regressions on pull requests and main, and
runs `scripts/desktop-compat.mjs`, the newest Desktop release's code on this runtime.
The two stable tag builds overlap with main CI. `scripts/release-checks.mjs` reads Actions metadata for the exact
commit. Both publishers require both main push checks. npm verifies its own tag and package only.
Desktop also checks the npm tag and candidate upload. The npm run builds without rights and publishes without dependencies
([what can publish](build-test-release.md#what-can-publish)). Native candidates stay within their original run. See [release checks](build-test-release.md#releasing).
In `desktop-release.yml`, `plan` checks the selected commit against `origin/main` and passes its SHA to each job.
The macOS arm64 and Windows x64 development tests run in parallel with the native package builds and their
packaged tests. The macOS launcher test rebuilds the runtime in a separate checkout. Only the
macOS packaging job has access to the signing environment. Publication requires every test and both native builds.
The signing job prefers a one-job arm64 Mac offered for that exact SHA. The host starts a fresh VM, issues a
repository JIT registration and advertises the online runner in `OA_MAC_SIGNER` for three minutes. A guest hook
checks the workflow, ref, SHA, job and attempt before checkout. No host directory or GitHub administration token
enters the guest. `scripts/mac-signer.mjs` selects the random label only while an independent
`mac-signer-guard.yml` job watches the same attempt. Missing or expired offers and retries use `macos-15`.
If the VM disappears before pickup, the guard can cancel and retry interrupted jobs within the original run.
A claimed job remains subject to all signing and test failures. The host destroys the guest after use.
The 0.27.0 and 0.28.0 manual retries use pinned Windows and macOS test fixes during development checks only.
The 0.31.1 retry uses the library response type from `55c7f809` for TypeScript checks on both platforms and restores the
tag before packaging. The development tests have their own unmodified copy of that tag. The release build
requires a clean checkout of the tag. Its publisher (`scripts/release.ts`) validates tag/source/signer and hashes and uploads only public
ZIP/DMG/code ZIP/checksums/report/manifest/update feed (plus the 0.19.x apps' ZIP and feed) and the Windows installer/ZIP/checksums/report
to an independent `desktop-v*` GitHub Release,
preserving existing assets and npm's Latest release. It checks existing bytes before a batch upload, verifies
the complete draft, and verifies anonymous downloads in a fresh directory after publication.

An installed app has one update, made only of what changed: `src/update-plan.ts` decides between the runtime (npm), this
app's code (a signed pack of about 1 MB) and the whole app, from what is installed, the newest release's manifest
(`desktop-manifest.ts`) and the runtime's own check. `app-update.ts` owns its state: one version, one download, one restart
(of the app, or of the service alone), a notice at most once a day, and the wait for a runtime npm does not list yet.
`desktop-release.ts` finds the newest Desktop from the tags, its release and its manifest; `app-update-electron.ts` is the
adapter: Chromium networking, `app-update-download.ts` (streams a file with real byte progress, verifies size/SHA-256, and
hands the whole app's ZIP through a capability-protected loopback server to Electron's native updater for
integrity/code-signature verification and installation), `code-pack.ts` and the runtime. `app-update-feed.ts` is the static
Squirrel JSON feed that the publisher still writes for apps up to 0.43.x. `desktop.updates` exposes checked, data-only IPC to
Settings and the update window. Checks default on (15 seconds after launch, then every 6 hours), downloads default off. The
runtime policy `bundled` or `off` makes every update the whole app. `apps/desktop/README.md` (Desktop application updates) has
the rules. Development, ad hoc and test builds never update. Locally installed
artifact apps keep their ad hoc outer signatures. See `apps/desktop/RELEASING.md` and `RELEASING.zh-CN.md`.

### Website

The public website (open-artifacts.ai) is maintained outside this repository and is deployed separately after a
release. Its documentation pages are rendered from `docs/` (EN and zh-CN), so a relative link in a doc has to point
at a file that exists in this repository.

## Owner access and delegation

- `packages/daemon/src/owner-access.ts` runs optional HTTPS listeners inside the local daemon. `open-artifacts
  access enable|status|code|devices|logout|disable` uses the local token-protected `owner.access` command. Only status is available
  to agent sessions. `owner-access.json` stores the explicit bind IP, browser name, port range and PEM paths.
  It restores on startup independently of loopback. Workspace-only daemons do not enable it.
- The latest one-use code lives in memory for five minutes. `owner-devices.ts` keeps the sign-ins, by the SHA-256 of
  the cookie's ticket. One for a visit lasts twelve hours, in memory. One the person keeps (`keep=1` on the sign-in
  form) lasts until 30 days without use and is also in `owner-devices.json` (mode `600`). A use is written, and the
  cookie sent again on the main port, at most once an hour. The end is a timer that looks again every twelve hours,
  because Node's timers hold 24.8 days at most. A sign-out is written before it counts, so that a restart cannot bring
  the browser back. A damaged file signs those browsers out and leaves the listener on.
- Only the person on this computer gets `remote.devices` in `access.status` and may call `access.signout`: not a browser
  signed in over HTTPS, nor an agent session. `access/changed` goes to the Library event streams only (`libraryEvent`),
  not to adapters.
- Disabling access destroys every connection and removes `owner-devices.json`. A page left open is refused its event stream (401) until the person signs
  in again. `keptOpen` (`shell/src/lib/shared-events.ts`) keeps asking, up to 30 seconds apart. Once the stream is back
  the Shell asks for its page's address, which opens the editor's port again. Each refusal also reaches every page of
  the browser (`REFUSED`), and so does coming back to the front: over HTTPS the page then asks `access.status`
  (`shell/src/lib/signed-in.ts`). On a 401 an artifact shows a line with **Sign in** (`signed-out.ts`,
  `PageEndedNotice.tsx`) and the library page loads again, which is the sign-in page.
- The host-only cookie spans ports, so use a dedicated name. The listener checks Host, Origin and fetch metadata,
  limits the main port to browser routes and removes credentials before forwarding. The CLI, MCP, Type API and
  Harness API stay on loopback.
- Editors and frame content use separate HTTPS ports, assigned on demand. `owner-ports.json` reserves origins across
  restarts. The daemon dispatches authenticated editor requests by internal name with port `0`, through the same
  control-path filter as local named requests. The type server receives `ownerOrigins` on open. Its Shell allowlist
  is separate from local requests. The frame host gets the outer Shell, inner shell and content origins for that
  artifact. The HTTPS surface is tested in `packages/daemon/test/owner-access.test.ts`; browser tests live in
  `e2e/owner-access.test.mjs`.
- The global `agentAccess` setting defaults to `protected`. `agentMay` in `agent-session.ts` applies to the CLI and
  daemon. `sharing` delegates artifact and folder shares. `full` also delegates CLI administration. Neither grants
  control of delegation, HTTPS access or browser-only consents. `access.status` reads the agent permission and
  browser connection state. `access.agent.set` changes only the agent permission. A same-origin POST to
  `/_open-artifacts/sign-out` revokes the session of the browser that asks and closes its streams. The CLI has `config get|set|unset agentAccess`.
- The prompt, portable skill, Harness skill, quickstart and tool definitions describe these grants. A delegated
  `Artifact share` with `lan` checks `modify`, requests one link (viewer by default) or stops sharing, and records the
  caller. Keep the agent header on delegated CLI requests. Cached text never replaces the check on the operation.

## Agent tools & wake loop

The shared comment controller in `editor-kit` records a posted thread even if its card has closed. It tracks
changes to the draft and selected thread separately from incoming thread updates, so a late save can finish
without replacing a newer draft. Sending to the agent still uses the posted thread ID.

The shared pin layout measures the participants and the number badge before positioning a stack and its open card.
Sheets uses a per-message list of author roles with empty identifiers, a message count and the same queued or working
state as the card. A Page can subscribe to draft positions and save notifications through `customAnchors`. The inner
shell keeps draft text in its comment store and sends only the id, string anchor and open state. A registration ends
when its controller is released, another replaces it or the page reloads.

`CommentPopover` in `editor-kit` places every shared comment card and lets the person move its edges
(`collab/use-card-edges.tsx`, with the numbers in `collab/card-width.ts`). The chosen width is the browser's, for every
artifact of its origin (`open-artifacts:comment-card-width`); a card keeps the place it opened at while it is resized,
and `onSize` reports the width it opened with, so a page that places its cards itself (Sheets) does not move one under
the pointer. `collab/send-choice.ts` keeps what a new comment's **Send to** starts as: one choice for the editors, and
one per artifact where the adapter names it (`sendChoiceOf`, Sheets). Only the box itself is remembered
(`setSendNew(send, true)`).

- **Tools** (defined in `packages/protocol/src/tools.ts`, implemented in `packages/daemon/src/tools.ts`):
  - `Artifact`: `quickstart`, `list`, `publish`, `read`, `open`, `call`, `adopt`, `import`, `delete`, `share`. `import`
    (kind `write`, needs `create`) makes a local copy of an artifact shared to the web from its copy link
    (`packages/daemon/src/share-copy.ts`), or of a design canvas, a slide deck, a design system or a page shared on
    claude.ai from its link (`packages/daemon/src/claude-artifact.ts`); `packages/daemon/src/import-link.ts` tells the two apart. An
    artifact's address on a connected site makes a local copy that syncs, where the person may edit it (`replica/pull.ts`) (see
    [Sharing to the web](#sharing-to-the-web-webshare)). The hosted MCP (`packages/host`) answers it `unsupported`.
    `read {type_url}` returns a type's instructions (its `SKILL.md` body: the part every artifact needs), and
    `read {type_url, path: "reference/<file>"}` one of the reference files those instructions name, on the daemon
    and on the hosted MCP alike; only the type's `reference/` folder is read that way (for a template on the daemon,
    a file absent from the template's `reference/` falls back to its base type's `reference/` folder; see
    [artifact-types.md](artifact-types.md), "What goes in `SKILL.md`").
    Creating answers the type's instructions (and the template's). `have_instructions: true` leaves them out, only when
    `Tools.sent` has them for the caller's session: a map in memory, by `sessionKeyOf`, of what creates sent, each part by
    id, uid, version and a hash of its text (`instructionKeys`). Otherwise the argument is ignored, without an error. A
    caller without a session is never recorded. quickstart's `next` offers the argument only when the record would
    honour it (`sentNote`).
    `quickstart` decides one thing in code, the same on the daemon and the hosted MCP
    (`packages/protocol/src/quickstart.ts`): whether the intent names a type exactly (`exactMatch`: its id, marketplace
    entry, title or one of its `intents`, after `normalizeIntent` folds case, width and punctuation; no scoring, no
    word splitting, the same rule in every language). A named type answers `match: "exact"` with `recommended` and
    `create`: a built-in type before the person's own before an installed one, an id before a title or intent, and
    several of the same standing are no pick; a built-in pick carries the templates built on it as
    `catalog.templates`. Any other intent (and no intent) answers `recommended: null` and `catalog` (`quickstartCatalog`):
    one line per enabled, runnable type (`catalogLine` in `prompt.ts`, the prompt's line cut by `textWidth`, where a
    Han character counts two), `templates` (everything not built in, used last first) then `types`, within
    `CATALOG_BUDGET` (8,000 columns: short lines for all first, full lines while the budget lasts, the rest counted
    in `note`); `types_total` counts them all. The model chooses a line and calls `quickstart {type}`, which the
    hosted MCP takes too. When the type answered is a template, `next` asks the agent to say which one it used
    (`chosenTemplateNote`; `packages/daemon/src/template-discovery.ts`, whose `quickstartCandidates` maps the
    registry's types to what the shared module reads).
    Only the highest-priority ties (`exactMatch.best`) move to the front of their group. For more than three,
    `next` gives their count so omitted ids stay out of the response. A built-in pick also reports omitted templates
    in `note` and leaves `list scope: "types"` out of `replaces` when the list is incomplete. The daemon uses a lazy
    `installedLookup()` per request to share a single read of `types.json` across matching and type details. The
    prompt and type lists use the same pattern. A subsequent request sees changes to the index.
    A `type_url` may name a template by its marketplace entry, `open-artifacts://type/<slug>@<marketplace>`
    (`TYPE_ENTRY_REF` in `refs.ts`). The home page's `library-page/src/components/PromptBox.tsx` uses
    `library-page/src/gallery/template-prompt.ts` to include this address and the output language in the copied prompt.
    A language selection is stored in `localStorage` under `open-artifacts.template-prompt.language` for copied prompts
    only. **Auto** clears the key and asks the agent to use the person's preferred language.
    `Tools.typeNamed` finds the type installed from that entry (`types.json`'s `marketplace`) whatever its id, else the
    one with the uid the marketplace lists (`Marketplaces.lookup`, the cache only), in `publish`, `quickstart {type}`,
    `read {type_url}`, `adopt` and `list {type}`. When a type requested in `quickstart {type}` or `publish {type_url}`
    (bare id or `<slug>@open-artifacts`) is missing locally, `Tools.resolveType` checks the official marketplace on
    demand (`Marketplaces.resolveOfficial`, reading/refreshing when unread or stale and allowed by
    `allowedMarketplaces`) and automatically verifies and installs an exact match (`Daemon.installOfficialType`,
    deduplicated per slug, refusing local id clashes and read-only sessions, broadcasting `types/changed`, auditing, and
    counting anonymous statistics only when the person was already told), returning `installed_template` and a note.
    One that is here goes through `Tools.upToDate` instead (`resolveType` with `autoInstall`, and quickstart's exact
    match): `TemplateUpdates.latest` (`template-updates.ts`) reads the official list again when it is older than
    `MARKET_STALE_MS` (`Marketplaces.latestOfficial`), compares the entry's digest and version with `types.json`, and
    installs the entry's package over it. It answers `held` instead when `folderDigest` is not the digest recorded at the
    install (files changed here), or the list or then the package asks for a capability or site the folder's manifest
    does not (`typeChanges`), or the package's instructions have new steps (`newSteps` in `instruction-steps.ts`, compared
    whole: addresses, commands, script files; `Changes.steps`, cut by `toldSteps` with `more`, which the details show too); `publish` turns that into a note. Types without a `base`, other marketplaces, disabled
    types and sessions that may not create are left alone. A call waits 5 s for the list and 15 s for the package; a
    package that comes later is kept for the next call and never installed behind an answer. Updates are audited and
    not counted in the statistics.
    Partial matches or ties return `type_missing` with official candidates in `current.available`; `read {type_url}`
    stays read-only. For a non-official marketplace entry not installed here, `missingType` answers `type_missing` with
    `current.entry`, `install_url` (`homeUrl` + `#templates/<entry>`, the template's details) and, when listed,
    `available`.
  - **The always-on prompt** (MCP `instructions`, `/api/open-artifacts.tools`' `instructions`): `agentPrompt` in
    `packages/protocol/src/prompt.ts`, given the workspace's enabled, runnable types by `Tools.instructions`
    (`promptTypes`). `<installed_types>` lists the types with a page of their own; built-in ones always in full, the
    others cut to id and title past `MAX_FULL_TYPES` (12). `<installed_templates>` starts with the rules for using
    them, as plain sentences (a matching request goes to the template; unless the person named it, say which one was
    chosen; a bare built-in name gets the built-in type), then the sentence that the list's lines are their authors',
    right above the list, whose lines alone start with `- `, and after it the count of those not listed. The list is ordered by the newest artifact made with each (`lastUsedByType`, from the records, as the home
    page's `lastUsed`), `MAX_FULL_TEMPLATES` (8) full lines (`templateLine`; an installed one's author text cut to
    `MAX_INSTALLED_TEMPLATE_TEXT`, 160), then id and title up to `MAX_LISTED_TEMPLATES` (24), the rest counted.
    `AGENT_PROMPT_VERSION` changes with the text. The adapters that put it in a system prompt themselves (DSH, Pi, OMP,
    OpenCode) pass it through `sessionPrompt` with the tools the session has, for each turn: nothing for a session with
    none of them, and no word of a tool it lacks. Where an app does not say which tools a session has, the text is whole.
    With `toolLoading` (the kit's `tool-loading.ts`: the plugin's setting, `OPEN_ARTIFACTS_LOADING`,
    `on-demand`) at `on-demand` they register the tools with the short texts (`tools.list` with `short`), hold them back and give `onDemandPrompt` and one small tool, `ENTRY_TOOL`,
    instead. The rules and the words that need the tools are in `packages/protocol/src/on-demand.ts`, each app's means in
    its plugin's `on-demand.ts`. Pi: registered with `defaultActive: false`, given with `setActiveTools`; Pi records a
    session's active tools and restores them. OMP: `defaultInactive`, and as OMP restores nothing, `session_start` and
    `session_switch` read the session's history (its `open-artifacts.tools` entry, results of the tools). Both take the
    system prompt once a turn, so `ENTRY_TOOL`'s answer has the instructions, and the prompt stays short while that answer
    is in the conversation. OpenCode: all are registered, and `session.hook('context')` takes one side out of each request, by
    the conversation in it and the sessions the hub gave them to. DSH holds the tools back from an agent
    (`tools.restrict` on its own scope) and decides on `agent/inbox/claimed`, the last event before DSH reads the
    step's tools and system prompt, so a message that needs the tools has them in its own request. A session whose last
    request had the tools (`requestHeader`) or the instructions keeps them. In DSH's `ptc` preset (the agent has `run_code`
    and not `Artifact` itself) it holds nothing back: DSH writes all tools into one text there and sends it again when one
    comes. Such an agent has the lean tools, registered on its own scope, and `leanInstructions` from its start
    (`OnDemand.brief`). The install preview carries the template's line as
    `promptLine`, and an update that changes it `changes.promptLine` (`previewPromptLine`).
  - `ArtifactData`: `get`, `list`, `query`, `set`, `update`, `delete`, `str_replace`, `batch`.
  - `ArtifactComments`: `read`, `reply`, `resolve`, `reopen`, `wait`. The daemon and remote MCP resolve a thread ID against the full list before checking its delivery state or previous reply. Writes use the resulting full ID. `reply`, `resolve` and `reopen` write only in a thread that was sent to the agent (it has `agent`) or, with `asked_in: "chat"`, in one the person asked about in the conversation; else they answer `NOT_SENT_NOTE`. The rule is `mayAnswerThread` in `packages/protocol/src/comment-threads.ts`, for both. Nothing can check `asked_in`: it keeps an agent out of threads between people unless it was asked, and is not a permission.
  - Every app gets the three tools and the instructions with short texts over MCP (`packages/protocol/src/short-tools.ts`:
    `shortToolDefinitions`, `shortInstructions`), a third of the whole ones, so the list never changes in a session. What
    they leave out is in what a call answers: `quickstart`'s `steps`, the create result, the wake message, `fix`, the
    skill. Before cutting a sentence there, check that one of these says it; a rule the agent needs before its first call
    belongs in the short text. Names, arguments and `enum`s are those of the whole definitions. An argument added to
    `Artifact` needs a short text, or `short-tools.test.ts` fails. `OPEN_ARTIFACTS_LOADING=always` gives the whole texts:
    the daemon is shared between apps, so the bridges send it as `X-Open-Artifacts-Loading` (`loadingHeader`,
    `wholeFromRequest` in `mcp.ts`). The MCP server of a site (`packages/host`) has the whole ones.
  - A harness whose profile says `leanTools` (`copilot`, `hermes`) gets `leanToolDefinitions` and `leanInstructions`
    (`packages/protocol/src/lean-tools.ts`): the everyday arguments declared, the others in the open object `args`. Only
    for an app that sends its model every tool whole and passes on what a schema does not declare; one that looks tools up
    gains nothing. For every caller, `Tools.input` puts what `args` holds beside `action` (`toolInput`; `release-guard.ts`
    reads calls in that form too), `Tools.call` answers `help`, and the `fix` of a refused argument says what the action takes. The table of what each action takes is
    `packages/protocol/src/action-arguments.ts`: an argument or an action added to a tool goes there too
    (`action-arguments.test.ts`).
  - `Artifact {action: "help", name}` also answers the topics of `skill.ts` (`HELP_TOPICS`, `helpTopic`), written with the
    same options as quickstart's `steps` (`Tools.stepsOptions`). The steps and the skill's `## Later` hold what every
    turn needs and the list of topics (`helpTopicsLine`); what an agent needs only sometimes goes in a topic, not there.
    `import` is an action and a topic, and answers both. `skill.test.ts` and `skill-permissions.test.ts` hold the budgets:
    6,000 characters for the default steps, 6,500 for every shipped profile, 10,000 a topic, 26,000 the skill, 4,000 its
    entry form. A site's
    MCP server answers `HOSTED_TOPICS` only (`hosted`).
  - `WHEN_TO_MAKE_ONE` (`prompt.ts`) is the one text on when to make an artifact, in the short instructions, the lean
    description and `onDemandPrompt`. Measure a change to it with real models, small ones too: they decide by it alone.
    `quickstart` takes another word for a type as `type` (`document`, `presentation`), since that is what they write there.
    `TYPED` in `skill.ts` and `typed-command.ts` (the prompt hook) say that the typed command always makes one.
  - `packages/daemon/src/plugin-skill.ts` (`fitPluginSkill`) renders a plugin's SKILL.md when it is built or assembled:
    the entry form where the profile in `vendor/harnesses/` has `mcp`, or `entry: "harness-api"` with native tools; else
    the full one. `claude-code` and `codex`, which pass on the server's instructions, get the short description
    (`skillDescription({ short: true })`), Copilot the standard front matter. It never reads the SKILL.md it replaces, and
    `copySkill` (`agents skill install`) always writes the full form, as the runtime that runs may be a plugin's. The
    adapters on `harness-kit` pass `form: 'entry'` to `renderSkill` themselves.
  - Ids and templates in the short instructions, the lean description and `onDemandPrompt` are chosen by last use and
    printed by id: the text, and the app's prompt cache with it, stays the same when a person uses another template.
  - `scripts/token-budget.mjs` measures all of these texts against their limits; its test runs in `npm test`.
  - The limits are Codex's. For a plugin's tool it gives its model the first 1,000 bytes of the description, a sentence
    with the plugin's name included, drops the text of every argument when the schema is over 5,000 bytes, and drops the
    arguments too when the whole declaration is over 8,000 (Codex 0.147 to 0.181). The 5,000 holds for every MCP server,
    one written in `config.toml` included. So a harness of `CUTS_TEXTS` (`packages/daemon/src/tools.ts`) has the short
    ones with `always` too; `daemon.test.ts` checks what `/mcp` answers `--harness codex` against the three limits.
    Claude Code cuts the instructions of any server at 2,048 characters, which `shortInstructions` stays under.
  - Codex also cuts a plugin's MCP `instructions` at 1,000 bytes (they become the description of the tools' namespace);
    those of a server written in `config.toml` stay whole. The daemon cannot tell the two apart, so
    `Tools.instructions` puts `firstInstructions` (at most 950 bytes: the main rules, `agentAccess`, the ids of the
    installed types) first, fills it with spaces up to the cut, and lets the other text follow
    (`instructionsShortFirst`).
  - Only MCP clients declaring the `io.modelcontextprotocol/ui` extension get `ShowArtifact`.
    If the extension lists `mimeTypes` it must include `text/html;profile=mcp-app`. In `packages/daemon/src/mcp-app.ts`,
    `clientAppMode` selects a read-only preview for `clientInfo.name` equal to `codex-mcp-client` (Codex Desktop),
    `github/autopilot` (GitHub Copilot desktop app), `claude-ai` (Claude Desktop chat), `local-agent-mode-<server>`
    (servers the Claude desktop app runs itself, for Cowork and Code), `claude-code` (Claude Code, which runs its plugins'
    servers; it declares the extension in the desktop app's sessions and not in a terminal) or `opencode`. The Claude
    desktop app takes only `https` origins with a domain name in `frameDomains`, so the live view cannot show there.
    Other MCP Apps clients get the live view, including VS Code local chat, Grok Build's classic IDE and Antigravity.
    The stdio bridge remembers this choice from `initialize` and sends `X-Open-Artifacts-UI: 1` and
    `X-Open-Artifacts-Preview` (`1` for preview, `0` for live). For Copilot desktop it also sends
    `X-Open-Artifacts-Copilot-App: 1` for older daemons. With an older bridge that sends the UI header
    but omits the preview header, `X-Open-Artifacts-Harness: codex` or `X-Open-Artifacts-Copilot-App: 1` selects
    the preview. Modern MCP requests carry their own client info and capabilities in `_meta`.
  - OpenCode's three native tools stay on the Harness API. With `options.preview`, `plugins/opencode/src/plugin.ts`
    registers a local `open_artifacts` server unless one already exists. It sets `OPEN_ARTIFACTS_MCP_PREVIEW_ONLY=1`
    on the stdio bridge. When OpenCode advertises MCP Apps (`experimental.mcp_apps`), `previewBridgeReply` in
    `mcp.ts` serves the card resource locally and forwards only `ShowArtifact` and `ArtifactPreview` calls to the
    daemon. Otherwise the bridge lists no tools.
  - The model calls `ShowArtifact {url}`. In preview mode it points to `ui://open-artifacts/preview.html`
    (`packages/daemon/src/mcp-preview.ts`). The daemon also serves this card at the earlier `copilot.html`
    and `view.html` resource addresses for cached tool definitions. Only the card calls
    `ArtifactPreview {url, page?, since?, comments?, open?}` (`_meta.ui.visibility: ["app"]`) through `tools/call`. Refreshes
    and page changes leave the agent's inbox and session ownership alone, and so does `comments: true`, which counts what
    Send comments would ask the agent to read (`openThreads` in `tools.ts`, and the requests not taken yet).
    `open` is Open in browser in the ChatGPT app: its cards may open `https:`, `codex:` and `codex-dev:` addresses only,
    and it answers success for the others, so the card (`drops` in `mcp-preview.ts`, by `hostInfo.name`) has the daemon
    open `view_url` plus a checked fragment through `DaemonOptions.browse`, never for the web connector (`chatgpt`).
    Local Chromium renders preview images. The page has `data-frame-capture` on its root from before it starts
    (`snapshotPreview`), and each editor's styles leave its bars, panels and selection out under it. The type server resolves slide numbers
    in presentation order (`packages/type-server/src/preview-slides.ts`; its `deckSlide` finds the one a `snapshot {slide}` names, pictured the same way) and the pages of the other types in
    `preview-pages.ts` (`previewPlaces`: a design's canvas and artboards in reading order, a whiteboard's pages, a film's
    scenes at their middle, tabs), each with the fragment that opens the editor there; a doc with one tab, a design system
    and a page go by the screen (`SnapshotRequest.screen`, at most `PREVIEW_SCREENS`). `since` is the stamp of an earlier
    answer (`contentStamp` in `daemon.ts`, from the content files alone): unchanged, no Chrome starts. The card checks
    after 20 s, doubling to 5 minutes, while it is on screen (not in Claude Code, below). `CARD_PREVIEW_ERRORS` are the failures a card names. For Data, `preview-data.ts` reads local
    CSV, TSV or JSON attachments and shared saved rows to supply the card's bar chart. It skips live queries and
    dashboard scripts. The browser link opens the full editor for comments and changes, or the library when `url`
    is absent.
  - Claude Code decides on a card's call as on the agent's own (`mcp_call` with `check_permissions`): the permission
    mode, the rules, a question to the person, or auto mode's model; `readOnlyHint` does not skip it. Once a
    `PostToolUse` hook has seen the result, whatever the hook answers, the card gets its `content` without
    `structuredContent` (2.1.358). So its mode is `preview-checked` (`X-Open-Artifacts-Calls-Checked: 1`):
    `toolCallContent` puts the answer in `content` too, the picture as an image block, the card reads either (`toolData`
    in `mcp-card.ts`), and it calls only when the person does something: no checks for changes, no count before Send
    comments. Auto mode's model took from 2 to 24 s to allow a call, so the `ShowArtifact` result carries the first page
    itself, an `ArtifactPreview` answer in `_meta['open-artifacts/preview']` (`FIRST_PREVIEW_META`), which Claude Code
    gives the card and not the model, hooks or not. When it fails or takes over 8 s the result comes without it and the
    card asks. The mode goes by the client's name, since Claude Desktop's chat starts the bridge with `--harness
    claude-code` as well.
  - The cards share one script, `cardKitJs` in `packages/protocol/src/mcp-card.ts` (no imports, so the host can serve it
    too): MCP Apps over `postMessage` or ChatGPT's `window.openai`, language, theme, height (with no scroll bar of the card's own:
    beside one the picture is narrower, and the height it says would keep the bar), Send comments and the message
    to copy when it is refused, `ui/update-model-context`, `ui/set-view-state`. `packages/daemon/src/mcp-pane.ts` is the
    preview (picture, chart, pager) in both `mcp-preview.ts` and the live view, which shows it in the page's place when the
    page did not appear and the host has `serverTools`; so `ArtifactPreview` is listed for live clients too. The ChatGPT
    connector (`chatgpt.ts`) serves the preview card at `ui://open-artifacts/card.html`. A site's `/mcp`
    (`packages/host/src/core/mcp/tools.ts`) serves `artifactCardHtml` there, which frames a page of the artifact:
    `ShowArtifact` answers its address in `_meta["open-artifacts/page"]` (`{url, until}`), with a page token of claim
    `c: 1` beside `s: 1` (`core/page-token.ts`): a viewer's snapshot that lives 30 minutes, the only page a site serves
    without `frame-ancestors`. A frame a policy refused looks like any other from outside, so the page says
    `open-artifacts:page-ready` (`withCardPageReady`) once it runs and the card shows it only then.
  - The default `ShowArtifact` view (`packages/daemon/src/mcp-app.ts`) embeds the live page. Its standard
    `_meta.ui.entrypoints` offers it as `global` and `thread`. Its `_meta["com.google.antigravity/ui"].entrypoints` registers `aux_pane` and `global` (left sidebar) entrypoints titled **Open Artifacts**; calling `ShowArtifact` with `{}` (no `url`) returns the daemon's library page (`http://127.0.0.1:<port>/_open-artifacts/home/library/`, `LIBRARY_PATH`, the same page `/` serves), which the view frames full-bleed. That page (`packages/shell/src/home/library/`) is `@openartifactsai/library-page` over the daemon's same-origin Library API (including `runtime.changelog`, backed by `packages/daemon/src/changelog.ts` and `vendor/CHANGELOG.md`, for the version badge beside the title and the changelog), speaking the home page's host protocol: it says `home_hello`, the view answers `host_hello` (`caps.artifacts`, its theme) to the frame's origin, and a card or a type tile (which makes an untitled artifact through `artifacts.create`, blank when the type's editor starts blank) sends `open_artifact`; the view takes it only from the library's origin and a valid id and frames that artifact's Shell with no bar of its own. It answers the Shell's `shell_hello` with `host_hello` (`caps.home`, `caps.browser`, its theme; sent again when the host's theme changes) and hides its bar at once, so the Shell's bar starts with a home button, whose `close` (from the Shell's origin) takes the view back to the library, and the Shell's title menu has Open in browser: the view takes `open_browser` only for an `/a/<id>` address on the sender's origin, opens it with `ui/open-link`, and when the host refuses or does not answer, its notice shows that address to copy. The Shell going to another artifact within the frame while the view has a library is answered the same way. When the Shell does not say `shell_ready` within 4 s (`HELLO_MS`: it took no host, as when another app's adapter declared its host origins) or the page did not show, the view's bar comes back, with its **Library** button. The page can also go elsewhere by itself (the Shell's Switch artifact or All artifacts, and its close button when it has no host, set `location.href`), so the view follows what its frame says without loading it again: a `shell_hello` from the daemon's origin for another artifact (`art_…` id) puts that artifact in the bar, Open in browser and Send comments, and a `home_hello` while an artifact shows takes the view back to its library (for a card in the conversation, which had none, the home page it reached becomes its library). A card in the conversation (`ShowArtifact {url}`) answers the Shell with `caps.toolbar` and `caps.browser` and keeps its bar (title, Full screen, Open in browser, Send comments); the Shell's `place` tells it the slide or tab for the model's context, the view state and Open in browser. The view keeps the address its frame is at, not the iframe's `src`, so reopening an artifact after such a move loads it. Its view frames the Shell or library page from the daemon's loopback origin (`_meta.ui.csp.frameDomains`) and declares `_meta["openai/ui"].permissions.loopbackNetwork` (`localNetwork` for a private-network origin), so a host that keeps apps on a public origin may let the frame past Chromium's Local Network Access. If the host's CSP refuses the frame (`securitypolicyviolation`), the view immediately offers Open in browser and the address to copy, or the preview when the host has `serverTools`. It takes the Shell's `shell_hello` (or the library's `home_hello`) as the sign the page showed; when none comes in time, the notice adds Retry. When `ui/open-link` fails or gets no answer, the notice points to the address.
- **CLI parity**: `skills/open-artifacts/scripts/open-artifacts.mjs` invokes the exact same daemon tool handlers over local HTTP (`artifact`, `data`, `comments`, `open`, `wait`, `mcp`, `hook`). `open-artifacts --version` / `-v` prints the runtime's version. The caller's workspace is `--workspace`, else the current folder unless that is inside a plugin's or a skill's own folder (`OPEN_ARTIFACTS_PLUGIN_DIR`, `PLUGIN_ROOT` and the app-specific `*_PLUGIN_ROOT` variables listed by `ownWorkspace` in `src/bin/open-artifacts.ts`), or a folder nobody works in (`isNoProjectFolder` in `src/paths.ts`: a drive's root, the temporary folder, Windows' own folder, where desktop chat apps such as the Gemini app start MCP servers): then there is none, and what is made goes to the home location. The MCP bridge and the hooks go by the same rule. A bridge with neither a workspace nor a session, for a profile that is `L1` with no `sessionEnv` and no `hookDialect` (`gemini`, `chatgpt`, an unnamed harness), sends the session `app`, so all of that app's chats are one session (`appSession`). With `--no-workspace` or `OPEN_ARTIFACTS_NO_WORKSPACE=1` the bridge omits `X-Open-Artifacts-Workspace`. MiniMax Code uses this when all sessions share one process in the home folder.
- **MCP callers** (`mcp.ts`). Each message can supply `_meta.sessionId`, `threadId`, `conversationId` or `chatSessionId` (Trae) and
  `workspace`. A conversation's registered folder takes precedence over the bridge's working directory, except when
  the daemon confines it to the workspace supplied by the bridge. A conflicting workspace then prevents creation. Without an ID, `bridgeSession` handles both MCP
  and `session.resolve`. `HarnessHub` marks an ancestor shared by different sessions of one app as ambiguous until
  restart. A nearer private process can still match. Otherwise only one recent session of the app can match, filtered
  by workspace when supplied (two hours by default, `OPEN_ARTIFACTS_RECENT_SESSION_MS`); when multiple sessions were
  seen in that window, `recentMatch` prefers the sole session still running a turn (neither ended by a `Stop` hook,
  whose `stoppedAt` is persisted in `sessions.json`, nor aged past `HOOK_TURN_MAX_MS`). Antigravity subagent hooks
  (`metadata.parentConversationId` on `GetConversation`, cached per conversation id) are ignored so `browser` and
  other subagents do not taint shared parent PIDs, pollute `sessions.json` / `recentSessions`, collide with their
  parent's active turn, or drain workspace inboxes. With several active matches (or several idle ones), the
  daemon keeps a known working folder but leaves new artifacts unowned so the next hook cannot take their feedback
  from the workspace inbox. Without a workspace, normal home placement and workspace confinement still apply.
- **Plugin launchers**. A harness reached only through the command line (`entry: "cli"`, Doubao Work) runs it through its skill's launcher, `plugins/doubao/src/launch.ts`, which sets `OPEN_ARTIFACTS_HARNESS` and `OPEN_ARTIFACTS_PLUGIN_DIR` (the skill folder) and takes `DOUBAO_*` credential variables out of the runtime's environment. MiniMax Code's plugin runs its MCP server and its hooks through the same kind of launcher (`plugins/minimax/src/launch.ts`, `OPEN_ARTIFACTS_PLUGIN_DIR` the plugin's folder, `MCODE_PROVIDER_API_KEY` and `MINIMAX_`/`MAVIS_`/`MCODE_` credential variables taken out). Both are settings over `packages/daemon/src/light-launcher.ts` (`launch`, `LightPlugin`), which picks the runtime, downloads the plugin's version when there is none, and never downloads for a `hook`: with no runtime, a hook exits 0 at once.
- **A plugin that is off in one session** (`OPEN_ARTIFACTS_PLUGIN=off`, for an app that runs another agent app and
  brings Open Artifacts itself). `pluginOff` is in the kit (`plugin-switch.ts`). `packages/daemon/src/plugin-off.ts` has what
  the commands then do: `servePluginOff`, an MCP server over stdio with no tools and no instructions that stays up until its
  client leaves, and `pluginOffRefusal`, the `plugin_off` answer of `artifact`, `data`, `comments`, `open` and `wait` when a
  plugin's launcher runs them (`OPEN_ARTIFACTS_PLUGIN_DIR`). `cli-main.ts` asks it in `mcp`, `hook` and `watch`, before
  anything starts a daemon; the light launcher asks it before it looks for a runtime; the plugins with code of their own
  return before they register anything. `harness --stdio`, an app's own connection, does not read it. `daemon run` drops the
  variable, so sessions the daemon starts later do not inherit one session's switch. Tests: `plugin-off.test.ts`, and one
  case in each plugin's suite.
- **Hosted permissions**. The Shell reloads the caller's `permissions.ask` and `permissions.export` on access
  changes and reconnect. The downloads capability reports availability to open editors and checks again at
  delivery. Page checks the sender at the host before queueing. Its comment and the agent request have separate
  lifetimes, so a failed send can be retried from the saved thread.
- **Copilot plugin** (`plugins/copilot/`) uses Agent Plugins 1.0.0. Copilot discovers the stdio server in
  `mcp.json` beside `plugin.json` and the hooks in `com.github.copilot/hooks/hooks.json`. Both run the launcher
  in `skills/open-artifacts/scripts/` with `--harness copilot`. The daemon selects the tools from the client's
  MCP capabilities and identity.
- **Codex hooks** (`plugins/codex/hooks/hooks.json`) run in the session's working folder. On Windows,
  `commandWindows` uses Node to resolve the launcher relative to `process.env.PLUGIN_ROOT` and import it as a file URL.
  Passing the launcher as the first argument after `node -e` keeps `process.argv.slice(2)` identical to the Unix
  command. Both PowerShell and `cmd.exe` are covered in `packages/daemon/test/codex-plugin.test.ts`.
- **Wake routing**: When a user clicks **Send to agent** in the Shell, comments go to the session that owns the artifact: live to a connected Harness API adapter of its harness (`wake.deliver`), else into the daemon inbox (an adapter's `held` answer also lands there, without the profile's nudge: the app starts the turn itself), delivered via app-specific hooks (`packages/daemon/harnesses/<name>.json`), background monitors/extensions (`open-artifacts watch`, which Claude Code's plugin starts the first time a session uses the skill, `"when": "on-skill-invoke:open-artifacts:open-artifacts"`, and which exits once its parent, or past any shells the first ancestor that is not one, is gone: `lifeline.ts`), a background `Stop` hook where Claude Code runs no monitor (its desktop app, `CLAUDE_CODE_ENTRYPOINT=claude-desktop`: `open-artifacts watch --rewake`, `asyncRewake` in the plugin's `hooks.json`; it long-polls `session.idle`, `idle-wait.ts`, which answers 1.5 s after the last message came to the session's inbox and takes nothing from it, then ends with exit code 2, so Claude Code starts a turn whose `UserPromptSubmit` hook takes the inbox; one wait a session, a newer one ends the older with `replaced`; `none` for a session that owns no artifact, has nothing in its inbox and used no artifact in the last 24 hours (`HarnessHub.usedLately`: one that did can be picked on the page), so other sessions with the plugin keep no process; while one is open a wake to that inbox answers `nudged: true`; it does not count as use of the daemon, and after a restart the hook asks again), channel notices from the stdio bridge (`mcp --channel`, optionally Claude Code's plugin: on `wake/state` with `via: "inbox"` for an artifact its session owns, a one-line `notifications/claude/channel` naming the artifact and no comment text, which takes nothing from the inbox), the `messages` array in tool responses (and in `structuredContent` where a result has one, which Claude Code gives its model alone; the command line sends `tools.call` with `take: false`, which leaves the inbox to the hooks of a session that has run one of a turn, `Daemon.turnHooks`, unless the call reads comments: a script's output is not the agent's to read), or `ArtifactComments {action: "wait"}`. `session.attach` takes the inbox; what an adapter took on a re-attach and could not hand on comes back with `inbox.return` (`Inbox.giveBack`: an open wait takes it, else it waits again ahead of newer messages). Taking an inbox (`Inbox.take`, or an open wait taking a message as it comes) and putting messages back report it through `Inbox`'s `taken`/`returned` options, and `WakeRouter.deliverWaiting` sends `taken` itself once what waited went live (an `artifacts.assign`); the daemon then broadcasts `wake/state` with `via: "taken"` (or `"inbox"`) per artifact that key owns, and the Shell's Ask pane marks what it sent delivered (`takenSent`).
- **Whether a session listens** (`Daemon.wakesOwner`, `TypeApiPresence.wakesIdle`; the page's "Waiting for the agent" or "… gets this on its next turn: send it a message to start one"): `HarnessHub.idleWake` says who starts a turn in an idle session of the harness, `app` (a connected adapter that takes wakes, a nudge, a `live` wake), `none` (`wakesIdle: false`), or `session` (hooks, no adapter and no nudge: Claude Code). For `session` the daemon looks at the owner session: a turn runs, `IdleWaits.listening`, a monitor or channel bridge of it reads the Library events (`watchWakes` names itself with `?monitor=<harness>&session=…`, or `pids` and `workspace`), an MCP events stream is open, or the Orca waker claims it. `IdleWaits.listening` holds for 10 s after a wait's time was up or a turn of a session that waited before ended (its hook waits again in a moment), and for 20 s after a wait woke the session (Claude Code starts the turn); a wait whose process went away ends it at once. Each change goes to the type servers only, as a `presence` event. A monitor from before `monitor=` does not count until its session starts again: the page then asks for a message although one is not needed. `ArtifactView.owner.wakesIdle: false` says the same to the Shell, which hears of a change as `harness/changed`. `listening.test.ts` and `rewake-hook.test.ts` hold it.
- **Local copies of published artifacts** (`ArtifactRemote.mode: "local"`, the default of a new publish; none is `live`,
  as is what a computer publishes that signed in with a preset's token, `LinkHub.startMode`).
  `remote` alone does not mean "edited on the site": code that asks this asks `mode !== 'local'` (the view address, the
  redirect of `/a/<id>`, forwarded tool calls, comments, titles, data refresh, history), while sharing uses the remote in
  both modes and the address for other people is always the site's.
  - *Which one the person sees* (`shell/components/WorkMode.tsx`): rows in the title's menu (`TitleMenu.tsx`), with the
    state, the next step and the other way of working, on the daemon's page and on the site's (the owner's, with a
    computer linked or a way back). In the bar only live work shows, as an icon in the title's button; a local copy shows
    nothing, so `CopyStatus.tsx` tells a copy that waits for the person (`copyTrouble`: a conflict, a sign-in, a failed
    sync) once in a toast with the step to take. A live artifact whose site is away says `offline` in its status and
    stays live; `notSent` says that Docs and Sheets keep nothing written meanwhile.
  - *The way back from the site's page* (`WORK_HERE_PARAMS`, protocol `work-here.ts`): the redirect of `/a/<id>` adds
    the daemon's loopback origin and a key (`WorkHereKeys`: an HMAC with a secret of this run) to the site's address,
    for the person's own artifact, a loopback `Host`, and a site whose `hello` says `features.here`. An Electron view
    gets it only when its request has `open_artifacts_here=1`, as Desktop's have. The site keeps the two parameters
    through its sign-in; its Shell remembers them for that user (`lib/work-here.ts`) and takes them off the address.
    "Work on a local copy" waits until all is saved and goes to
    `/a/<id>?open_artifacts_work=local&open_artifacts_here_key=<key>` on this computer: a small page
    (`packages/daemon/src/work-here.ts`, never in a frame) that posts `artifacts.sync.mode`, says how it goes, and opens
    the artifact. It starts by itself only with the right key, or in an app whose view ticket came with it; else it has
    a button, as any web page can write such a link. The site never calls the daemon. A page that was told of no
    computer (opened by its link, in a browser that never came from one) has a plain link instead, to the same page at
    the default port with no key (`USUAL_HERE`, `usualWayHere`), in a new tab since nothing may answer there; the daemon
    then asks. A daemon before 0.39 takes no such link and sends it back to the site, which the menu says. On a phone,
    and in a frame, there is only the sentence.
  - *Service* (`packages/daemon/src/replica/`, `Replicas` in `types.ts`): keeps the copy, decides when it syncs and
    syncs it. Everything else only calls it. `refusal` says why an artifact cannot be local: `site`, for a type whose files
    only its type server writes (`store: "doc"` or `"workbook"`: Docs, Sheets) on a site whose last `hello` did not say
    `features.stores` (kept with the remote, so that it is known offline). `GET artifacts.sync` that would answer `site`
    asks the site again first, for at most 2 s (`Replicas.statusNow`), and the library's menu and the Share panel read a
    refused status each time they open; a `hello` that says something else is told to the open pages (`LocalCopies.siteOffers`).
    When the site says it later, nothing turns local by itself; when it stops saying it, the copies stay and their status says why they wait.
  - *A sync*: hash the folder; ask the site once for all its copies (`link.changes?since=&after=`); with nothing new on
    either side, stop there; else `link.manifest`, download what differs, and join three ways, base, local and site
    (`replica/merge/`, pure, by the type's own format). Then one atomic `link.files` with `if_match`, and only after it
    the folder, each file only while its hash is still the one the sync began with. The site numbers an artifact's
    changes: `remote.change` is the last one the copy has, `remote.seen` the last one the site told of, and `seen >
    change` means something is waiting there. Events (comments, requests to the agent) have one cursor per computer, so
    each computer with a copy gets them.
  - *Docs and Sheets* (`replica/stores.ts`): the daemon has neither the Docs model nor the Sheets engine and never writes
    `doc/` or `sheet/`. It asks the artifact's own type server through reserved actions (`STORE_ACTIONS`, protocol
    `store-sync.ts`). `open-artifacts.store.merge` joins the three versions and touches no file: a doc by the ids of its
    blocks and characters (`type-server/src/docs/merge.ts`), a workbook by its log of edits, from where the two logs part
    (`sheets/merge.ts`). `open-artifacts.store.apply` with `home: true` puts files in the folder as the store's one
    writer, only while each file has the hash the sync began with, and tells the open pages, so that nobody's next
    keystroke is refused; `refused` means that the folder moved on, and the sync starts over. It is the first write home,
    before the other files: a stop after it finds the store as the site has it (`state.coming`). A call may take 5
    minutes, and bodies of these actions up to 256 MiB. In the request to the site, store files go with the others in the one
    atomic `link.files`; there too the type server applies them. What the site cannot take (422 `invalid_store`, 423
    `locked`, 413 `too_large`) becomes the copy's error and waits for the longest retry or a change here. Files of one
    copy alone (`ownStorePath`: locks, command line sessions, a doc's versions) are never compared, sent or fetched. In
    `live` mode nothing of this runs: calls are forwarded to the site.
  - *A large doc*: a Cloudflare object has 128 MB of memory, and refuses a doc that takes more than
    `hello.limits.storeMemoryBytes` in one request. Both sides count with the protocol's `store-size.ts`. When the changes
    take more, `open-artifacts.store.split` (`type-server/src/docs/split.ts`, pure) parts them into requests that go one
    after another (`sendParts` in `replica/sync.ts`): new tabs and the contents of deleted ones, then the manifest, then
    the tabs that changed. The site has a whole doc after each, also when the new manifest drops a drawing that a waiting
    tab still shows: a manifest that has both goes first. Each request has the `if_match` of the one before, and
    `state.sending` says from the start what may be there, so a stop or a change on the site between two of them is the
    case of a request that landed in part. A site from before the limit was stated answers 413 to the whole, and gets the
    parts by its older count (`docFileMemoryBefore`).
  - *Clearing out*: before a doc is sent, at most once a day, `open-artifacts.store.tidy` clears it out
    (`DocStore.tidy`, `docs/kept.ts`). A drawing that no tab and no deleted tab has shown for a week leaves the manifest,
    which every change of a drawing sends whole. It is kept in `doc/history/.unused/` and is back as soon as a tab shows
    it again: an undo, an earlier version, the other side's change. That needs `features.tidy` of the site. Versions name
    their drawings by content (`doc/history/.drawings/<sha256>.json`) instead of holding a copy each; those from before are
    written anew, a second's worth per sync, each checked to say the same. No version is taken out.
  - *Replica folder*: `<OPEN_ARTIFACTS_HOME>/replicas/<id>/` (700, files 600) keeps the contents both sides last agreed on
    (`base/<sha256>`) and the open conflicts and their answers (`state.json`). Unpublishing or deleting removes it.
    `replicas/counts.json` counts, for each site, the syncs with changes, the ones with changes on both sides and the ones
    that asked the person; `doctor` shows them (`local-copies`), nothing sends them.
  - *HTML both sides changed* (a slide, a board, a page, a preview): `Plan.joinHtml` asks `mergeHtml(base, mine, site)`
    (`replica/merge/html-join.ts`), which pairs each side's elements with the base's and joins attributes, style
    properties, words, children, style rules and a board's script. It reads the result again (tags close, nothing is lost
    or doubled, every name in use exists, joining once more changes nothing). `null` where anything is unclear, and the
    file is a conflict as a whole: it may ask too often, never join wrongly.
  - *Conflicts*: nothing is sent and no working file is touched. The three versions are written to
    `_agent/conflicts/<path>/{base,local,site}`, the owner's session is told once
    (and no more once they are settled), and the answers come back through
    `Artifact {action: "sync", answers}`, `open-artifacts sync --mine | --site | --both` or the page. The words for all of
    them are in `replica-text.ts`. A conflict inside a store has a `#` in its path
    (`doc/tabs/<tab>.json#<block>`, `sheet/edits.jsonl#<sheet>/<row>/<column>`): the whole file's versions are written
    once, `replica/parts.ts` reads from them what each side has in that place (`artifacts.sync.version`), and an answer
    holds as long as that place is as it was, whatever else changes in the file. More than 12 cells of a sheet are
    shown as the ranges they fill (`conflicts.ts`); an answer may name a place, a range, a file or `all`, and the most
    exact one counts.
  - *When* (`sharing.sync`, `sharing.syncEvery`): `replica-triggers.ts` tells the service that the person or a session came
    to an artifact (`opened`), that a turn that worked on it ended (`turnEnded`) and that its last page closed (`pages`,
    from the event streams and sockets that pass through the daemon's port, or the type server's presence reads). The
    service adds the quiet time after a change (`OPEN_ARTIFACTS_SYNC_QUIET_MS`, 2 min), the timer and the retries. An idle
    copy makes no request, and the site's event stream is open only while one of its artifacts is `live`.
  - *Surface* (`daemon.ts`): `REPLICA_ROUTES` (`artifacts.sync` GET and POST, `artifacts.sync.mode`, `artifacts.pull`) with
    the guards of the publish routes, and `REPLICA_EVENT` on the library's and the page's events. `live` turned on from
    `local` has `returnsToLocal` and goes back when nobody uses it (`OPEN_ARTIFACTS_LIVE_IDLE_MS`, 30 min). `shares.ts`
    syncs before it unpublishes or makes a snapshot of a share, and refuses while a conflict waits.
    `local-copies-*.test.ts` hold this part with a fake service.
  - *Someone else's artifact* (`ArtifactRemote.owner` and `role`, absent for the person's own; always `local`):
    `replica/pull.ts` makes the copy for role `editor` (`artifacts.pull`, and `artifacts.import` or `Artifact import`
    with an artifact's address on a site, `artifactAddress`), and an artifact with no link for the others. Nothing is
    asked of a site without `features.shared`. The site reads the role anew on each request, and `link.changes` and
    `link.events` never name these artifacts: a copy asks `link.manifest?change=` when it is opened or synced, whose
    answer has the role and the owner's name, and `same` in place of the files when the number is the one it has. What
    may be sent is narrower than for an owner. `replica/editor-paths.ts` leaves out the paths a site refuses from an
    editor (it agrees with the site's `host/src/node/editor-writes.ts`: change both together), a refusal that names a
    path leaves that one out too (`stays` in the result), and `replica/own-comments.ts` builds the `comments.json` that
    is sent from the site's and this person's own changes: new messages carry the name of the last `hello`, and nobody
    else's words, reactions or names change. While the role is lower than `editor` the state is `read_only` (code
    `not_editor`): changes come home, none go out. A 404 on a sync, while the site still says `features.shared`, ends
    the copy: one store write takes `remote` away and sets `endedCopy`, which the Shell shows (`EndedCopyNotice.tsx`)
    until `artifacts.sync.ended` says it was read; the sync's answer and the owner's session have it too. What only the
    owner may do is refused by `ownersOnly` (`replica/mode.ts`) with the owner's name and the address on the site:
    publish, unpublish, every share, shared folders, the site's name for it, a page's capabilities and `artifacts.data`;
    so is `artifacts.sync.mode` to `live` (`unsupported`). The Share panel has one card then (`ShareTarget.owner`), with
    no settings and no Stop. `replica-shared.test.ts`, `replica-own-comments.test.ts` and `local-copies-shared.test.ts`
    hold it.
  - *The site's side* (`features.sync`): each artifact in the catalog has a change number from one counter of the site
    that only grows (`artifacts.seq`, migration 22). The counter is raised and the number written in one transaction, so
    whoever reads a number has every lower one too. A site rolled back to a version before 0.38.0 writes no numbers:
    once it is at this version again, each start gives one to every artifact whose edit or trash time is later than its
    number's (`numberMissedEdits`; the partial index `artifacts_uncounted` has only those, so a start reads no other).
    Everything that may change an artifact's manifest or title gives a new number after the content is written. Page
    edits, Link pushes and MCP publishes report themselves (`touchContent`, `touchWritten`). Comments, uploads,
    documents, workbooks and what actions write do not: on Node `host/src/node/change-watch.ts` looks at the folders of
    open artifacts, listed in `<dataDir>/watched-artifacts.txt` so that a start after a crash looks again; on Cloudflare
    `host-cloudflare/src/room-changes.ts` hears each committed write of the room, with a kept flag and an alarm. A
    deleted artifact, or one that changes owner, leaves a removal record for 180 days. `link.changes`
    (`core/link/changes.ts`) answers from the catalog alone: the asker's artifacts above the cursor (500 a page) and the
    events this computer has not had (200 a page). No room, type server or Durable Object starts for it.
  - *Events per computer*: a computer is its agent token row. `wake`, `data-refresh` and `agent-session` are done for all of a
    person's computers by the first that acknowledges them; `files` and `artifact` are news for each (`outbox_seen`). `skip`
    passes over events of artifacts a computer does not have. The live streams follow the same rules. News nobody fetched is
    removed after 30 days.
  - *Atomic pushes*: `link.files` with `atomic` writes all contents aside, then checks every `if_match` and puts the files in
    place in the artifact's own turn (`TypeServer.exclusive`), so no save of a page falls between the check and the file. One
    mismatch means nothing is written (`refused`). When the process dies between two files the computer gets no answer and
    compares again.
  - *Last sync*: `link.agents` with `copy: true` keeps the time. While that computer has no stream open, pages get it as
    `syncedAt` and say when the computer last synced instead of that it is away.
- **When the folder of a `live` artifact is compared with its site** (`LinkHub.schedule`, `changedHere`, `siteDue`): a change in the folder and the rescan timer (`OPEN_ARTIFACTS_LINK_RESCAN_MS`, 30 s) compare the folder with `ArtifactRemote.base` on this computer first, and `link.manifest` is asked only when a file differs, on a `changes` event, once the event stream is back after it was away, and every 10 minutes (`OPEN_ARTIFACTS_LINK_SITE_CHECK_MS`) in case an event was missed; with no stream, on every rescan. So an idle artifact costs its site nothing (on Cloudflare each manifest starts the artifact's room). A pull that replaces a doc's or a sheet's file written on this computer (`doc/`, `sheet/`: the site's server writes them, so they are never pushed) keeps that file under `_agent/conflicts/` and tells the owner; the store's bookkeeping (dot files, `doc/history/`) is not kept.
- **The agent on a site** (`POST link.agents`, `features.agents`; `LinkAgentState` in `packages/protocol/src/link.ts`): the site cannot see whether a session listens, so the daemon says it for each artifact it published there (`Daemon.agentForSite`, sent by `LinkHub.agentsChanged` as each link stream opens and when a word of it differs): the agent's name, `wakesIdle`, `unowned`, and, only while nothing starts a turn, `opens` (the session's own deep link works here) and `newIn` (the app a new session opens in); never a session's id, title or model. The catalog keeps it in `artifact_agents` (migration 21), `core/link/owner-agent.ts` turns it into the presence of `typeApi.presence`, the boot's `cloud.agent` and `ArtifactView.agent` (`opens` and `newIn` to the artifact's owner only), and `agent-changed` tells open pages. A computer that says nothing counts as before: connected means online. The owner's button posts `artifacts.open_session {id, fresh?}` to the site, which queues an `agent-session` row for the Link stream (409 while no computer is connected or it did not offer it; a row older than `AGENT_SESSION_MAX_AGE_MS` is not sent). The daemon opens what its own records and profiles say (`Daemon.openForSite`) and the event names no address; the artifact keeps its session until the new one takes it over. `link-routes.test.ts`, `app-roles.test.ts` (host), `remote-sync.test.ts` (daemon) and `e2e/host-auto.test.mjs` hold it.
- **Owner state** (`HarnessHub.statusOf` in `harness.ts`, read by `ArtifactView.owner`, `TypeApiPresence.presence` and `Ownership.present`): a session an adapter attaches is what the adapter says. Without one, `hookStatus` says: `running` from a `UserPromptSubmit` (or a `Stop` that hands messages over) until a `Stop` with nothing left (`hookRunning`/`hookStopped`, at most `HOOK_TURN_MAX_MS`); between turns, `idle` while a hook saw the session within `ownerGoneMs` (`sessions.json`'s `seenAt`), for a harness whose profile names a `hookDialect` and no `nudge` (`hookPresence`) and a session no adapter attached in this daemon's life; else `offline`, and for an app with a `nudge` the daemon's `wakes` says whether it is there. A hook turn starting or ending, a hook that brings a session back (`remember`), and the sweep (every 5 s: a hook turn past its limit, a session whose `seenAt` passed `ownerGoneMs`) emit `changed`, so open pages follow (`harness/changed`). `hook-presence.test.ts` and `e2e/shell-hook-presence.test.mjs` hold it (issue #144: WorkBuddy's sessions read offline all along).
- **Session info** (`packages/daemon/src/session-info.ts`): what the person knows the owner session by, its title in its app, its model and reasoning effort (`SessionInfo`), read by the strategy its profile names (`sessionInfo`: `antigravity`, the title from the running app's language server found by its hub file and the model of the latest `PLANNER_RESPONSE` in its brain transcript, labelled as `start.modelsFrom` labels it; `codex`, `session_index.jsonl` and the rollout's latest `turn_context`; `claude-code`, the transcript's `custom-title` and latest assistant `model` and `effort`). Like `sessionWorkspace` it is never taken from an adapter's profile. `HarnessHub.infos` (`SessionInfos`) keeps each session's for 15 s, reads lazily (`get` answers at once and reads in the background; `peek`, used for artifact lists, never reads) and is marked stale by `remember`; a read that finds something new emits `info`, which the daemon broadcasts as `harness/changed`. It reaches `ArtifactView.owner` (`agentName`, `sessionTitle`, `model`, `effort`) and `TypeApiPresence.session` (with the app's title), and from there `AgentStatus.session`; the type server passes it only to an owner's page and never when hosted (`agentFor`). The Shell shows it in the top bar's working line and the Ask pane (`OwnerSession.tsx`); editor-kit's `agentSessionLine` puts it under a thread's working note; the docs editor parks the agent's caret at the end of the thread it took (`workingThreadOf`) until it writes. `session-info.test.ts` (daemon) and `agent-session.test.ts` (type server) hold it.
- **Feedback as MCP events** (Beta; [mcp-events.md](../integrating/mcp-events.md)): MCP revision `2026-07-28` and the
  Events extension (`io.modelcontextprotocol/events`), one event type `artifact.feedback`. Protocol, no Node imports:
  `packages/protocol/src/mcp-modern.ts` (per-request `_meta`, `server/discover`, the mirrored `MCP-Protocol-Version`/
  `Mcp-Method`/`Mcp-Name` headers, `-32020`–`-32022`), `mcp-events.ts` (`events/*` params, errors `-32023`–`-32027`,
  the stream's notifications, Standard Webhooks signing, control envelopes), `mcp-feedback.ts` (the event's `data` and
  schema, shared by both servers), and `serveModern` in `mcp.ts` (an `McpEndpoint` with `modern`/`events`). Daemon:
  `/mcp` always answers a request that names the revision (`Daemon.mcpModern`; `events/stream` as SSE in
  `mcpEventStream`); `McpEventsHub` (`src/mcp-events.ts`) is one more taker of a session key's inbox
  (`Inbox.listen`, consulted after an open wait, so `WakeRouter` reports `via: "events"`; `Inbox.takeMatching` for
  polls and a stream's start), logging first to `EventLog` (`src/mcp-event-log.ts`, `<home>/mcp-events/<key>.jsonl`,
  header `{epoch, floor}`, cursor `<epoch>:<seq>`, 500 entries / 14 days); `Tools.call(..., {feedback: false})` for a
  client that declares the extension. The stdio bridge opts in with `--events` / `OPEN_ARTIFACTS_EVENTS=1` and relays
  streams, reopening them with the last cursor. Host (`OA_MCP_EVENTS`, `core/mcp/config.ts`): `core/mcp/events.ts`
  (`HostFeedbackEvents`: one agent token with `comments`, wakes on artifacts in its `mcp_seen`; a claim marks outbox
  rows delivered and acked with `events_token`/`events_seq`, migration 16, and those rows are the replay log; cursor
  `<seq>.<id>`, `eventId` `fb_<outbox id>`), `core/mcp/webhooks.ts` (`McpWebhooks`: subscriptions and deliveries in
  `mcp_event_subscriptions`/`mcp_event_deliveries` and `outbox.events_pending`, migration 17; reserve, then a 2xx
  confirms; retries 10 s/30 s/2 min/5 min, then suspended; run by `startMcpWebhooks` on Node), and `routes.ts`
  (`serveModernPost`, `mcpEventStreamHandler`). On Cloudflare the Worker hands an `events/stream` (by its `Mcp-Method`
  header) to the site hub, which serves it from the `outbox` events it hears; the hub also runs webhook delivery from
  its alarm (`oa_webhook_users`, `oa_hub_due`, at most 10 POSTs an alarm) and the hourly cron's sweep.
- **Request ledger** (`packages/daemon/src/requests.ts`): where each request and comment thread a page sent stands, by its id (`waiting`, `taken`, `drafted`, `done`, `stopped`, `failed`), a file per artifact under `requests/`. For what the owner typed (`isAskRequest` in `packages/protocol/src/wake.ts`: an Ask-pane message, `ask_…` with no label, or a request from an editor's own Ask field, known by its checked `userText`, since an editor labels every request), it also keeps the person's `text` and the agent's `reply` / `repliedAt` (captured from the session's `Stop` hook via `hook-reply.ts`, or recorded explicitly with `ArtifactComments {action: "reply", url, thread_id: "<request id>", text}`, which the wake's last lines ask for), so the Shell and Desktop list both kinds in the Ask pane, with the replies, and restore them across reloads. A button's request (Ask agent to fix, an export to a destination), a comment handed over as a request, a staged request and what a collaborator or an untrusted type's page sent keep no `text` and are not listed (`ArtifactView.requests` and `request/state`; stripped from untrusted `TypeApiPresence.requests`). It is the one place that state is kept: `Inbox`'s `queued`/`taken`/`returned` options, the router's live delivery and the hub's `turnEnded`/`pollTook` tell it, and nothing else works the state out. Pages read it by id (`TypeApiPresence.requests` → `AgentStatus.requests`; `request/state` on the event stream and `ArtifactView.requests` for the Shell). What waits for an artifact follows its owner (`WakeRouter.follow`: a message that comes to wait in an inbox whose session no longer owns the artifact moves on). `packages/daemon/test/request-ledger.model.test.ts` plays seeded random sequences of sends, attaches, polls, hooks, give-backs and owner changes against a real daemon and checks after every step that each request is in exactly one place and that the ledger agrees with the inboxes. On a site the catalog's `request_states` table is the same record (`Catalog.requestsOf`), written with the outbox row; the owner's daemon reports changes over `link.requests` (`LinkHub.requestState`), and both hosts give it in `typeApi.presence`. The row also has what was typed (`asked_text`, from the wake's own payload through the same `askWordsOf`) and the agent's answer (`reply`, `replied_at`, reported by a daemon to a site with `features.replies`). Only `requestsOf(id, { words: true })` and `askOf` read them, for the person the artifact belongs to: `artifact?id=` and `LibraryFeed` compare the user with `ownerUser` and not the role, which is `owner` for a site admin on every artifact. The `request-state` event carries neither, so it can cross processes and reach every viewer's stream. See [wake.md](../integrating/wake.md#where-each-request-stands).

- **What the person typed and selected** (`wake.request.parts`; `normalizeUserText`, `normalizeSelectionSnapshot` and
  `withRequestParts` in `packages/protocol/src/wake.ts`): an editor's `agent.send` may add `userText` (its words) and
  `selectionSnapshot` (the selection at Send, built with `selectionSnapshotOf` in `packages/editor-kit/src/agent.ts`).
  The type server's `normalizeRequest` keeps `userText` only when the request's `text`, after `trimStart`, starts with
  it, and clamps the snapshot (4096 bytes; `text` dropped first, then items). The daemon's `queuePageWake` (the
  `type.wake` route and Link's `wake`) drops `userText` for a type that is not trusted or is remote, and keeps the
  snapshot. Ordinary Ask messages use the request’s full text as `userText`. On a local hand-over, the Shell passes
  the person’s brief separately in `artifacts.ask`. The daemon checks that the rest of `text` exactly matches its
  take-over prompt for this artifact. The ledger keeps just the brief and the agent still gets the whole message.
  `wakeMessage` copies both onto `source.requests[]`; the agent's `text` is the same as without them. Design, Slides,
  Design System, Whiteboard, Data and Sheets send them. Docs sends them with a comment: `CommentsCapability.sendToAgent`
  takes `userText` and `selectionSnapshot` (`POST _api/comments/send`; built in
  `packages/docs-editor/src/comments/send-parts.ts`), `DbHost.sendThread` keeps the words only when `threadUserText`
  finds them in the thread's newest message (the sender's, perhaps after an `@agent` mention), and
  `threadRequestText` then starts the request's `text` with them. The page's broker (`packages/runtime/src/broker.ts`)
  passes both on to the Shell, which hands them to the type server as they are. Docs addresses a checked reply
  to the agent before saving it, so the live send and offline replay both use this path.
- **Comment numbers and annotations** (`packages/protocol/src/annotation.ts`, `packages/server-sdk/src/frame/comments.ts`):
  every thread in `comments.json` has a stable number `n` (`#12` on its pin), given from the file's `next` and never
  reused; a file from before numbers is numbered on read by `createdAt`, the same way on every read, and the first write
  keeps it. `findCommentThread` takes `#12` as well as an id or a prefix. A message may carry an `annotation`
  (`readAnnotationInput` checks it against `ANNOTATION_LIMITS`): marks in the comment's coordinates, the elements they
  touch, and a picture, which `CommentStore` writes from the page's base64 PNG (and WebP or PNG thumbnail) to
  `_comments/<message id>/marked.png` and `thumb.webp` beside `comments.json` (atomically, at most 500 per artifact,
  never through a link out of the folder; removed with its message or thread, and taken back when the write fails).
  The thumbnail draws strokes at a minimum width so they remain visible after reduction; the full-size picture and
  the marks in the annotation keep their original widths.
  Pages read a picture with `CommentsCapability.asset` (`GET _api/comments/asset?thread=&message=&file=` on a type
  server, the `comments.asset` cap on a page type). `agentView` gives the agent `n`, `target`, `space` and each
  message's annotation with its picture as a path (absolute when the type server is on this computer). The wake's
  `threadBlock` and a comment request's `requestBlock` (`WakeRequestItem.comment`, set by `DbHost`'s `sendThread`) print
  the number, place, target box, marks in words and picture (`wake.comment.marks`); the daemon names every picture in
  the artifact folder on this computer (`packages/daemon/src/comment-pictures.ts`), for wakes and `ArtifactComments
  read`. `_comments/` travels in the export archive and Link like `comments.json`, is not an edit to Link or the host's
  MCP events, is left out of a web share (as comments, `leftOut.comments`), and is not in the version history.
  A page run by frame-host says where each comment is: the page's runtime (`frame/client/runtime.ts`, `placeOf`)
  describes the element (id, else a selector; kind; words; box in document CSS pixels) and the page's space
  (`{kind: 'page', unit: 'px', width, at: {file, view?}}`) and adds it as an optional `place` to its `comments`
  calls (`compose`, `create` and `sendToAgent` on an `anchorFor` anchor) and to `__open_artifacts_comments_moved`; the
  inner shell (`shell.ts`, `comments-ui/main.tsx`: the adapter's `place`) passes it on to `create`, `sendToAgent` and
  `move`, and the frame core keeps what `readCommentPlace` accepts as `location.target` and `location.space` (no
  `at.file` outside page mode; a move without a place drops the old one). Every field is optional both ways: an older
  page sends none and its comments are stored as before, an older inner shell ignores it. Pages offer no mark tools
  (no `comments.annotate` in the chrome report), though comment and reply composers accept a clipboard-pasted reference
  image (stored through the same `_comments/<message id>/marked.png` + `thumb.webp` annotation picture pipeline with
  `marks: []`).
- **Agent apps as model sources** (`packages/daemon/src/models/harness-sources.ts`): `HarnessSources` lists each app
  once (`harness:<name>`), by the best way it has now: `adapter` (a hub connection that declared `caps.sample`; its
  rounds go through `HarnessHub.sampleRound`, `sample.create` with `SAMPLE_ROUND_TIMEOUT_MS`, `sample.cancel` on
  abort or timeout, `sample.delta` routed back, a keepalive delta every 20 s so the gateway's idle timer holds), `mcp`
  (an MCP client that declared `sampling`; `packages/daemon/src/models/mcp-sampling.ts`) or `cli` (a profile's
  `generate`, `cliSources()` in model-gateway; a shipped profile whose program is not found is left out). An app seen
  by adapter or MCP that has gone stays listed as not connected. `ModelService` resolves `harness:` refs through it,
  `models.list` returns its `views()` as `harnesses`, and the consent dialog's choices put the artifact's owner app
  first, then the apps whose views opened it (`HarnessEmbeds.openersOf`), then the rest. Usage records of a harness
  source carry `way` and `source` (the app's name). MCP sampling: the `initialize` answer gives a sampling client its
  own `Mcp-Session-Id` (`oa-…`); `GET /mcp` with it opens an SSE stream the daemon writes `sampling/createMessage`
  down; the client's POSTed responses are matched to the pending request (202); `DELETE /mcp` forgets the session; a
  closed stream fails its pending rounds (`disconnected`) and the session is kept 2 minutes. `open-artifacts mcp`
  (`relaySamplingStream`) keeps that stream open for its stdio client, asks for a session again after a daemon
  restart, and never starts an idle daemon. The stdio harness bridge (`stdio-bridge.ts`) forwards `sample.create` and
  `sample.cancel` to a host that declared `caps.sample` and passes its `sample.delta` on. `doctor --harness` reports
  the way (`harness-generate` check) without running a model; conformance checks a profile that declares
  `caps.sample` lists `sample.create`.
- **Keys** (`secret-store.ts`, `key-keeper.ts`): the keys in `models.json` and `send.json` are in the operating system's
  key store (`security`, `secret-tool`, DPAPI through PowerShell; a secret goes in on standard input, each run has a time
  limit), the file having a reference in the same field (`oskey:<id>#<last four>`, `dpapi:<ciphertext>#<last four>`;
  `packages/protocol/src/key-storage.ts`), or in the file itself (`keyStorage`, `file` by default outside the shared
  home). `KeyKeeper.change` puts and reads back new keys before the file is written; `settle` moves what is there at the
  start and when the setting changes; `key-store.json` lists the ids of this home, so one no file names is swept. A
  reference is resolved in the daemon only, just before a call: the gateway never gets one, and a request that gives one
  as its key is refused. Runtimes up to 0.41.0 know nothing of references and send them as keys
  ([settings](../settings.md#where-your-keys-are-kept)).
- **Web search** (`sample` with `webSearch`; model-gateway `providers/web-search.ts`): a source says in its description
  (`ProviderDescription.webSearch`) that it can. The Messages provider (the `web_search_20250305` tool with
  `max_uses`, a paused turn continued at most twice) and `OpenAIProvider` (the Responses API, `openai-responses.ts`,
  `max_tool_calls`, `store: false`) do, only at the provider's own address. Gemini does not: its requests cannot cap the
  searches, and its terms want search suggestions shown. A search tool is sent only when the call asks for it and the
  context says the page declares it (`webSearchDeclared`), which the daemon sets from the artifact's record and never
  for `runtime: 'editor'`, and `BrowserModels` never sets. The cap is `SAMPLE_MAX_WEB_SEARCHES`. A grant records that
  the person was told (`SampleGrant.webSearch`, every tier); `lookupSampleGrant` answers `reask: 'webSearch'` without
  it. Usage records carry `searches`; the `done` line carries `sources` and, for `json`, `jsonFrom` (where the text
  after the last search starts).
- **Daily limits**: `SampleLimiter`'s `days` counts per source over every artifact, from the usage records of the local
  day (`UsageBook.sourceCounter`, a record's `sent`) and the calls running now; only a source with a key passes one.
- **A source's model and effort**: a key source's `effort` and `models.json`'s `harness.<name>` (`{models?, effort?}`,
  the person's choice for an app's command line) are parsed and changed by model-gateway `sources.ts`
  (`modelsFileOf`, `applyModelsSet`, with `HarnessSources.checkChoice` as the host's check). `HarnessSources` merges the
  choice over the profile's `generate.models` (`chosenModels`) for the `cli` way only, and gives the resolved source
  its `effort` (a level the profile's `generate.efforts` lists); the gateway uses the page's `effort` first, else the
  source's, and the answer cache keys on the resolved model and effort. `views()` carries `cli`
  (`HarnessCliChoiceView`: takes a model, its efforts, whether it lists, its suggested names, the profile's defaults,
  the choice, whether it applies). `models.catalog` (`GET`, for the Shell and the Settings page: refused from another origin and
  inside an agent's session) runs the profile's `generate.listModels` once in an empty temporary folder
  (`models/cli/catalog.ts`, `ModelCatalog`: kept a day, a failed list read again, 20 s limit) and parses it
  (`lines`, `cursor-models`, `copilot-help-config`, `codex-models`). The Shell's `ModelPicker` (search, virtualized
  list, a typed name the list lacks) and `HarnessChoiceEditor` edit it; `SourceModelChoice` (`lib/source-choice.ts`) edits a source's default model and effort
  in the consent dialog (the selected source; its `models.set` is sent before the page is allowed, "Don't allow" sends
  none) and in the AI models panel (the source in use; each change is sent at once). A command line's process group is ended when
  the round ends too, so a helper it left running does not outlive it.
- **Media: sound, pictures and video** (the contract in `packages/protocol/src/media.ts`, measuring in
  `media-measure.ts`, the gateway in `packages/daemon/src/media/`, the vendors in `packages/media-providers/`): every
  local artifact has a `media` action the daemon answers (`Tools.mediaOp` in `tools.ts`; not in any type's action list). Without `kind` it answers
  `MediaService.offers` (each kind's default source and its `describe`, or null and `MEDIA_SETUP`). A call with `kind`
  requires `modify` even for transcription, which leaves the artifact's files and ownership unchanged. Every answer that
  hands out a local type's instructions (`publish` creating one, `adopt`, `read {type_url}`) carries the same as
  `media` and starts its `instructions` with `mediaStatusText` (`media/status.ts`): after the host's note, the call
  shapes of the kinds set up (`howLine`; "Once one exists:" on a type read), a sentence on the agent's own built-in
  tools for the kinds marked `either` (`ownLine`), then one line per kind from the offers. The call to
  `offers(…, {waitMs: 3000, install: false, agent})` runs one `describe` per source in parallel with a shared deadline.
  A slow source's capabilities are omitted that time. Nothing is downloaded and no key, address or vendor option is
  shown. `agent` is
  `ownMediaApp(caller)` (`tools.ts`): the caller's profile's `agentMedia` (`agentMediaOf` in `harness-profiles.ts`;
  shipped, adapter-reported or the person's), which only words the lines: `offers.first[kind]` is `app` (the agent's
  own tool first, the source named as its fallback), `source` (`media.prefer.<kind>: "source"` and a source there:
  "always <source>") or `either` (the general sentence), and `offers.app` names the app. No session or an unknown app
  reads as `either`; nothing probes the agent's tools and nothing is counted for them. The
  manifest's `media` (`TypeInfo.media`) only orders those lines and names the type under each kind
  in Settings → Models; a remote type gets no section and no `media`. With `kind`,
  `MediaService.call` checks the request (`mediaRequestProblem`), takes `media.default.<kind>`, describes the source
  (kept 10 minutes, cleared on any write of `media`), refuses what it requires and the source lacks
  (`mediaUnsupported`, `unsupported`) and drops what it only prefers. It validates input files before using an hourly
  slot, checks them again after a queue wait, and uses a `SampleLimiter` per kind
  (`MEDIA_MAX_RUNNING` 2, `MEDIA_MAX_WAITING` 4, the hour counted from the usage log by kind), and runs the source
  (`media/command.ts`, on `models/cli/process.ts`'s `runCli`: no shell, a new empty folder as working folder and
  `outDir`, `MEDIA_CHILD_ENV` plus `NO_COLOR` and the key in `OPEN_ARTIFACTS_MEDIA_KEY`, its own process group ended
  whole on cancel or `timeoutMs`, streaming UTF-8 decoding, the key scrubbed from both output streams). A `provider` source runs
  the providers package (`media/package.ts`: `OPEN_ARTIFACTS_MEDIA_PROVIDERS`, beside the runtime, this checkout, or
  the cache `~/.cache/open-artifacts/media/<version>/`, downloaded from the npm registry with its sha512 checked, at the
  first use or by a runtime update, `cacheProviders`); a
  `command` source runs the person's program. The daemon resolves links before reading files inside the run folder.
  `media-measure.ts` supplies the providers, daemon and site with file signatures and extensions. The daemon reads
  the format (`mediaContentType`), measures the file (`mediaMetadata`) and corrects a mismatched extension in a
  temporary copy. It stores each file through the type's `upload` action, the call's `upload` object added to its
  arguments (a design system's `group`); a type without one, or a file its upload refused, goes in the folder's `media/`
  and a refusal is said in the answer's `note`.
  A call longer than `MEDIA_ANSWER_WAIT_MS` (20 s) answers `{task, pending: true}` and ends as a task of the type
  (`taskEnded`). The `onSuccess` callback records ownership for generated files and supplies the same notes on both
  immediate and background results. Music, sound effects and video (`media-kinds.ts` in protocol: their requests, results, caps,
  checks, `MEDIA_KIND_DEFAULT_LIMITS` and `mediaRunLimitOf`; `media/clips.ts` and `media/status-clips.ts` in the
  daemon) go the same way: a video (`MEDIA_BACKGROUND_KINDS`) always answers as a task once accepted or after 3 s and runs up to
  `MEDIA_VIDEO_RUN_TIMEOUT_MS` (30 min; the broker's media wait and the page's per-progress wait follow it), and is
  measured by `videoInfo` (`media-measure.ts`: the `moov` box, no decoder). Their default hourly limits are lower
  (music 10, video 4), the daily ones per source with a key ten times those (`mediaDailyLimitsOf`); the Settings test of a video source only describes it. One record per call goes into the usage log shared with `sample` (`usage/models.jsonl`), with `kind`
  and `units` (`chars`, `seconds`, `images`, `pixels` for a video's frames), never the text, audio, prompt or key; model-gateway's `UsageBook` keeps
  them out of the model totals and sums them in `ArtifactUsageSummary.media`. When a media call ends, the daemon
  sends `media/used` with just the artifact ID to Library streams. Its Shell refreshes the summary and any open
  usage panel. For an artifact that has only used media, the AI mark shows today's media calls across kinds.
  The person's routes
  (`MEDIA_LIBRARY_ROUTES`: `media.list`, `.set`, `.remove`, `.test`, `.describe`, `.install`; config in
  `media/config.ts`, the `media` part of `models.json`) refuse every write, the test and the description from another
  origin and inside an agent's session, and write an `audit:` line; `open-artifacts media` (`cli-media.ts`) calls
  them, refused but for `list` inside an agent's session (`PersonAct` `media-sources`). An agent app's adapter can be a source too
  (`caps.media`, feature `media.create`, `harness:<name>`): `MediaService.choose` takes the artifact's own choice
  (`grants.json` `artifacts[id].media.sources`), then the owning session's app when its adapter makes the kind, then
  `media.default.<kind>` (which may be `harness:<name>`), never another app; `media.prefer.<kind>: "source"`
  (`mediaPrefersOf`; written by `media.set {prefer}` and `open-artifacts media prefer`, the person's only) swaps the
  last two. Agent, page and editor calls all go through `choose`; `#runAdapter` sends `media.create` through
  `HarnessHub.mediaCreate` (progress `media.progress`, cancel `media.cancel`) with the run folder as `put.dir` and the
  inputs' paths, plus one-time addresses for an adapter elsewhere (`media/links.ts`, `/__media/<token>/<name>`: `GET` an
  input, `PUT` a file, closed with the call), and reads its files from that folder as a command's. `media.list` lists
  such apps (connected, or seen and gone, greyed with `reason`); the stdio bridge forwards the three methods for a host
  that declares `media`. `upload` answers an audio
  file's `dur` and a picture's `w`, `h` (type-server, `mediaMetadata`). The doctor's `media` check reads the files
  only. No vendor code is in the runtime, the daemon, model-gateway or the types; Artifact's `openWorldHint` is set
  when a set-up source is remote (`toolDefinitions` `media`). In a `command`, `~` and a leading `~/` in any word are the home
  folder (`homeWord`); nothing else in it is expanded. A program's source with no `label` is listed by its name.
  `media.set` keeps a source's `options` and `timeoutMs` when an edit leaves them out. The manifest's `media` is
  checked by `types check` (`template-check.ts`: `media_invalid`, a warning). The MCP instructions'
  `<making_artifacts>` (`packages/protocol/src/prompt.ts`) has one line on generated media, and the unified skill's "Fill it" step one sentence.
  A page type (frame-host) without `upload` keeps the files as its own uploads through the hidden frame action
  `open-artifacts.media.store` (`FRAME_MEDIA_STORE_ACTION`). Every stored file gets a provenance record
  (`MediaProvenance`: kind, source label, name, model, the request's replayable parts, `by`, `at`, `maker` (`source`:
  a source of the person's, through the daemon; `app`: an agent app's own tool) and with `app` the caller's harness
  name, both set by the daemon and never taken from the agent; records written before them read back `by: "agent"` →
  `app`, else `source`; never a key, and
  key-looking strings removed by `provenanceText`) in `<root>/_blobs/media-provenance.json` (`media/provenance.ts`, at
  most 2,000 records); `Artifact call upload` with `provenance` (checked by `mediaProvenanceOf`, stripped before the
  type sees the args) records one `by: "agent"`, `maker: "app"`; its `app: true` (a tool the app has built in) lets
  `source` be left out, the app's title then used (`uploadWithProvenance`).
- **A tool of a connector as a media source**: `media.sources.<name>.tool: {server, name}` (instead of `provider` or
  `command`) with `preset` and/or `map` (`packages/protocol/src/media-tools.ts`: `MEDIA_TOOL_PRESETS`, the mapping's
  checks `mediaToolMapProblem`/`mediaToolEntryProblem`, `mediaToolResolve`, the argument templates `mediaToolArgs`,
  the result locators `mediaToolAt`/`mediaToolPick`). A tool without parameters takes an explicit `args: {}`.
  The daemon's side is `media/tool-source.ts`
  (`describeToolSource`, `runToolSource`, `toolSourceProblem`, `toolSourceDoctor`), over a `MediaToolHost` that
  `daemon.ts` builds from `PageMcpService`'s `boundProblem`, `boundTools`, `boundCall` and `boundServers`: the same
  `ConnectorsHost` and `host:<name>` adapters, without a page's declaration, grant or per-call confirmation (binding
  is the person's consent), counted in `connector-usage.json` for the artifact (`mcp/used`) but not for a test or a
  voices list. `MediaService.#runTool` calls only the bound tool (one call per speech line) and its mapping's voices
  tool, in a run folder of its own; files come from result blocks, from `{outDir}` (`result.paths` realpath-checked
  inside it) or from `https` addresses (`media/tool-fetch.ts`, `fetchToolFile`: no credentials, a pinned lookup that
  refuses any non-public address, `isPublicAddress`, at most 3 redirects re-checked, 64 MB, 60 s), then `#finish` as
  for a command. A connector missing, off or not lent makes `media.list`, the offers and `media` answer
  `available: false` with the reason (`#withToolState`). For `host:` sources, Settings uses the connected apps'
  last known general listings. An active request rechecks the tool and any polling tool against the one-minute
  listing cache, even while the source description and voices are cached for ten minutes.
  The person-only route `media.tools` (`MediaToolsRequest`,
  `toolList`) lists the connectors, their tools and the presets for Settings' **A tool of a connector**
  (`library-page/src/settings/MediaToolPicker.tsx`, `logic/media-tool-sources.ts`) and `open-artifacts media tools`;
  `media add --server --tool` writes a binding. The tool's arguments and answers never reach the log or the usage
  record. Music, sound effects and video map like any kind (presets `elevenlabs-sfx`, `elevenlabs-music`,
  `minimax-video`): `capsOf` promises `instrumental`, `loop`, a video's `firstFrame`, `references` and `silent` only
  when the mapping's `caps` say so and its `args` use the value, brings `{seconds}` into `caps.seconds` (`{ms}` too),
  and a video's first frame goes as `{firstFrame}`, apart from `{references}`; a site never runs a tool source.
  `clipCalls` makes music and sound effects in as many calls as `perCall` needs (`{count}`, `{n}`), each clip read by
  `result.n`/`result.failed` or in order, a failed one in `failed`. A mapping's `wait` (`MediaToolWait`, checked by
  `mediaToolMapProblem`; `mediaToolTaskOf`, `mediaToolPending`) is a long job: `media/tool-wait.ts` (`waitForJob`) asks
  only the named tool, every `every` s (5 at least), until the run's deadline (the kind's limit, a video's 30 min),
  stopping on the call's signal or `MediaService.close()` (the daemon's `close`); `describeToolSource` refuses a
  server that does not list it. Each call is given the least of what is left of the run and its server's limit
  (`MEDIA_TOOL_CALL_MAX_MS`, the connector client's 10 minutes; `MEDIA_TOOL_LENT_CALL_MAX_MS`, a lent server's 2,
  which the app keeps and `runToolSource` enforces with its own timer). For requests longer than `fetch`'s five-minute
  idle timeout, `HttpMcpClient` starts the POST with Node's HTTP client. The MCP deadline and abort signal cover
  both headers and events without replaying a quiet request. A timeout warns that the service may have charged.
  `toolSourceLentLimit` (`mediaToolLentSlowKinds`: music or video made in one call of a `host:` server) is the
  warning `media add`, the doctor and the add-a-source steps give.
- **Making it again from the editors**: `packages/runtime/src/media.ts` has `remakeRoute(provenance, offers, canAsk)`
  (`maker: "source"` and that kind available → `source`, else `agent` when the agent can be asked, else no button),
  `transcriptTimed(offers)` and `createMediaLookup(media)` (cached offers and provenance). Slides
  (`services/regenerate.ts`, the stage menu's **Regenerate image…**) and Docs (`images/regenerate.ts`, **More →
  Regenerate image…**) call `media.image` with the stored request (prompt editable) and swap the picture in one undo
  step, or send the request to the agent (Docs: a comment on the picture). Motion: `captions/transcribe.ts` captions a
  take or a video scene's sound from `media.transcript` segments (only when the source gives timings);
  `voiceover/rerecord.ts` records one changed narration line again with the stored voice, rewriting the asset document
  and that line's `text`/`dur` (`narrationLineWrite`), or asks the agent.
- **Media from pages and editors**: a page declaring `media` gets `use("media")` (`client/runtime.ts`, `__frame_cap`
  `media`: `call`, `cancel`, `limits`, `provenance`) for the owner only (`grantsFor`); the inner shell posts the call
  to `/api/frame/media` (`FRAME_MEDIA_ROUTES`), an NDJSON stream of `ack`, `progress`, `ask` and one `end`
  (`frame/media-relay.ts`), which frame-host (`FrameHostCore.mediaStream`, `FrameEnv.media`) sends to the daemon's
  Type API `type.media` (`.limits`, `.provenance` are plain JSON). An editor's `media` capability (`MediaCapability`,
  `packages/runtime/src/media.ts`, over a `MediaTransport`) goes to the type server's `_api/media*`
  (`packages/type-server/src/media.ts`, owner only, `stores.media` in the session) and on to the same routes; in a
  Shell the broker carries it (`BROKERED_METHODS.media`). `MediaConsent` (`media/consent.ts`) asks the first call of
  each kind with a `grant/ask` event (`cap: "media"`, `choices: []`, `media: {kind, source, label, remote}`), which
  the Shell's `GrantDialog` answers through `grants.answer`; allowed, `grants.json` keeps
  `artifacts[id].media.allow[kind] = {source, at}` (asked again when the source changes), refused,
  `artifacts[id].media.denied`, and calls answer `not_granted`. An older Shell ignores an ask whose `cap` is not
  `sample`. The AI models panel reads `media.list` and writes the artifact's source per kind, or forgets the
  permission, with the person-only route `media.artifact` (`MediaArtifactRequest`, `GrantStore.setMedia`).
- **A page's devices** (`camera`, `microphone`, `speech`, `geolocation`, `motion`, `midi`, `screenshare`;
  `FRAME_DEVICE_CAPABILITIES` in `packages/protocol/src/page-capabilities.ts`): no grant and no `use()` namespace.
  frame-host's session lists the declared ones (`devices`), and the Permissions Policy of the page's frame is the gate:
  the inner shell's `allow` names a feature (`camera *`) only for a device the person allowed, and a change takes a new
  frame, since a document's policy cannot change. `*` is needed because Chrome does not match an origin whose host has
  `_` (an artifact id) in `allow` or in `frame-src`. The inner shell has no say: it asks the outer Shell (`devices` /
  `devices_r`, `devices_changed`), and without one, or in an embed, a card or a picture, every device is `unavailable`.
  Open Artifacts Desktop has no browser question behind that gate, and the Shell delegates the camera and the
  microphone to every type's frame, so its session guard asks again: a request passes only from an artifact's own
  origin, in a view of that artifact's Shell, for what `grants.list` says the person allowed (`apps/desktop/src/devices.ts`).
  What the app never lends (MIDI, the motion sensors, screen capture) its views' `Permissions-Policy` header refuses,
  and the outer Shell answers `unavailable` for a device its own document cannot delegate (`delegates` in
  `shell/device-shell.ts`), so nobody is asked for what would then be refused.
  The outer Shell decides (`shell/device-permission.ts`: the question, the cooldown after a refusal, the Permissions
  panel; `shell/components/DevicePermissions.tsx`) and keeps the answers (`lib/device-consent.ts`): on a computer in
  `grants.json` `artifacts[id].devices` (route `grants.devices`, the person's Shell only); on a site in the viewer's
  `localStorage` (`oa.devices.v1:`); a visitor's in memory. The outer iframe's `allow` must name every feature too. The
  page runtime (`client/runtime.ts`) replaces the browser calls of the devices the frame lacks, so a call asks first.
- **Media on a site** (`OA_MEDIA=viewer-key`, the default, `OA_MEDIA_ENDPOINTS`: `parseMedia` and `mediaSummary` in
  `packages/host/src/core/config.ts`, the Cloudflare config the same; a host plugin's `media`, `media.create` in
  `packages/host-plugin/src/contract.ts`): `siteMediaConfig` (`core/app/site-media.ts`) gives the boot's
  `cloud.media` (`SiteMediaConfig`, `packages/protocol/src/media-site.ts`: `viewerKey`, `endpoints?`, `site?` the
  plugin's description) on the Shell and the home page; `siteMakesMedia` decides frame-host's `mediaBy: 'shell'` and the
  type server's `hosting.media`. The Shell's `browserMedia()` (`packages/shell/src/lib/browser-media.ts`, a lazy chunk
  behind `lib/media-backend.ts`) loads independently of the text gateway. Both use `lib/browser-storage.ts` for
  versioned storage and merging usage across tabs. Media registers its own consent handler with `models-backend.ts`
  even when `OA_SAMPLE=off`. It keeps the viewer's media sources in `localStorage` with the model sources
  (`oa.models.v1:` + account, a tab-only key in memory; usage in `oa.usage.v1:`), asks with
  `lib/browser-media-consent.ts`, and runs the media providers' browser build (`packages/media-providers/src/browser.ts`,
  bundled by `browser-build.mjs` with its `node:*` imports pointed at `src/browser/`, emitted by the Shell's Vite build
  as `assets/media-providers-<hash>.js` and imported at first use from `__OA_MEDIA_PROVIDERS__`). A provider's `browser(config, kind)` says what a page
  cannot do (OpenAI's realtime speech, the Speech SDK); a command source, a `${ENV}` key and the reserved name `site`
  are refused. Per kind, the site's source comes first when it makes the kind and supports the request
  (`POST /api/open-artifacts.media.site`, `SITE_MEDIA_ROUTE`, owner and editors in a browser, agent tokens refused,
  `perHour` counted from the audit log, `media.site.made|failed|refused`; `GET` answers the hour), then the artifact's
  own choice, then the kind's default. A page: frame-host grants a declared `media` to every viewer
  (`mediaBy: 'shell'`, `mediaEdits` in the session); the inner shell loads `media-shell.js`
  (`frame/client/media-shell.ts`), refuses a non-editor `not_granted` (`SITE_MEDIA_EDITORS_ONLY`), and posts
  `media_call` (`call`, `cancel`, `limits`, `stored`; protocol `shell.ts`) to the outer Shell, which answers
  `media_ev` (`SiteMediaEvent`: `wait`, `progress`, `made`, `error`, `result`) from `shell/site-media.ts`. The made bytes come back to the inner
  shell, which stores each file (`FRAME_SITE_MEDIA_ROUTES`: `/api/frame/media/store` as an upload, `/keep` the
  provenance in `_blobs/media-provenance.json` with `by` and `maker` set by the server, `/provenance`), shaped by
  `siteMediaResult`; a call keeps the document it was asked in, so the frame's `load` after the page started ends only
  the calls of documents before it (`dropBefore`). An editor's `media` goes through the cloud broker (`cloudProvider`
  with `editorMedia`) and the type server's `hosting.media` routes (`packages/type-server/src/site-media.ts`:
  `_api/media/input`, `/keep`, `/provenance`, uploads through `_api/assets`). The app origin's `connect-src` adds
  `mediaConnectSrc`. `OA_MEDIA=off` without a plugin: no `cloud.media`, no `mediaBy`, and a page's `media` is not
  served. The site's remote MCP refuses `Artifact call media` (`unsupported`); a Link-published artifact's agent
  calls it on the computer, and the files and their provenance sync up. Music and sound effects are shaped as clips
  (`music-<n>`/`sound-<n>`, measured with `audioSeconds`, counted in `{seconds}`); video never runs on a site
  (`SITE_MEDIA_VIDEO_REASON`/`SITE_MEDIA_VIDEO_FIX`, `siteMediaKindProblem`/`siteMediaKindFix`): the browser build's
  `browserProblem`, `BrowserMedia` (a `notOnSite` kind state the Settings row shows) and the site route all refuse it
  `unsupported`, and the plugin contract warns when `kinds` lists it. Hourly limits default to the protocol's
  `MEDIA_KIND_DEFAULT_LIMITS` (music 10, video 4, others 30), for a viewer's sources and a plugin's `perHour` alike.
- **Captions and coverage** (`packages/type-server/src/captions.ts`, `src/docs/coverage.ts`): `read-captions` is one of
  the type server's own actions (`SERVER_ACTIONS`, so every type but the page kinds has it): `cuesOf` reads `.vtt`,
  `.srt`, `json3` and timed text into cues without the repeats of rolling captions, `captionsText` writes them under the
  chapters of yt-dlp's metadata, and `captionTrackOf` picks the one track by `language`, not by the `-orig` ending, which
  each dub of a video has too. A Docs tab's `coverage` counts the words of each `##` section (`amountOf`: a Han or kana
  character is one, so is any other word) against the cues of the same minutes. Its floors by pair of scripts
  (`coverageFloor`) were set on finished transcripts. Both read files of this computer: a hosted site refuses them
  (`unsupported`, `LINK_REFUSED_ACTIONS`), and the daemon runs them on a link's local copy (`LOCAL_ACTIONS`,
  `LOCAL_RENDERS`).
- **Sending an artifact to another service** (the contract in `packages/protocol/src/send.ts`, the service in
  `packages/daemon/src/send/`, for people [Sending a doc](../send.md)): two halves that know nothing of each other. The type
  converts: a target takes an artifact when the `format` enum of the type's `export` action lists the target's format
  (`article`, `docx`, `markdown`, …; `article` is HTML with inline styles and its pictures as files, or with
  `look: "plain"` the tags alone, with `markdown` the same text as Markdown too, and with `videos` the uploaded videos as
  files; `facts: true` what a send form shows). A diagram or formula, of a code block or in a line of text, is written in two passes (docs-core's `article.ts`): the first
  lists it as a picture to draw, by its source; whoever makes the article has `articleDrawingPage` drawn, and the second
  pass gets what became of each (`drawn`). Copy HTML does the same in the page's own browser
  (docs-editor's `topbar/drawn-export.ts`). The daemon delivers: `SendService` (`send/service.ts`) fills in what was left out, runs the export
  (`Tools.sendSource`, up to 5 minutes, into a temporary folder it checks and removes; inside the artifact's `exports/`
  when the artifact is confined to a workspace), hands the file to a `SendProvider` (`send/provider.ts`) and keeps a
  record for the next update. What was left out comes from the caller's last send, else from the doc (`sendFieldFrom` in the protocol, used by the form
  too: `facts.properties` are the doc's `properties` in `doc.json` and the original its text names, docs-core's `properties.ts`;
  never a switch), else from the field's default. `sendFieldsProblem` then checks every field, also in the form (`format: "url"`), before anything
  is converted or uploaded; a site's provider checks again with what the site says at that moment. One send runs per artifact and target, for 10 minutes at most; a cancel, a time limit and a
  connection that broke after the request went out (`uncertain`) are told apart, and nothing is sent again by itself.
  - A page has an `article` format too, so that an animated SVG arrives as markup: `frame/article-action.ts` in
    `server-sdk` (`article` and `export`, in `localPageActions` only; the core's `frameActions` refuse both, unlisted). The
    source is asked first for its one `data-oa-article` element (`articleMarks` in the protocol's `article-html.ts`), with no
    browser. `readInnerPage` (`src/snapshot.ts`) then opens the page as the camera does, as a read-only visitor, and reads the
    element once it is not `aria-busy`. `frame/article.ts` is pure: what WeChat would do to the HTML, and the HTML sent. The
    daemon asks the source as well (`send/page.ts`), for `send_targets` without a type server. A picture that is a file of the
    folder has the reference `file/<path>` beside `blob/<id>`; `folderPicture` keeps it to the artifact's content.
    `withPictureAddresses` puts addresses in `<img>`, `<image>` and styles, for WeChat and Micropub. The WeChat provider reads a
    draft with an `<svg>` back and compares `svgCounts`. A failed look is a note, never a failed send.
  - Providers are `send/providers/` (WeChat, Feishu, Google Docs, and `micropub` for a blog or website; `index.ts` lists
    them, `SEND_PROVIDERS` in the protocol describes them) and `send/command.ts`, a program of the person's ([protocol](../integrating/send-program.md)), run by
    `runProgram` (`media/command.ts`) as a media source's program is, with its key in `OPEN_ARTIFACTS_SEND_KEY`.
  - A blog or website speaks Micropub ([what it is sent and may answer](../integrating/blog-endpoint.md)). What one site
    takes is known only from its answer to `q=config`, so its provider has `describe`, as a program does: each part the site
    says stands in place of what `SEND_PROVIDERS` says, but never `leaves`, which decides what an agent may do. The answer is
    kept for 10 minutes and asked again by a test. Texts of a site are data: short, on one line, shown as the site's words.
    The token goes to the endpoint's host and to one other, `mediaHost` in `send.json`, which a passed test writes after the
    person saw it. `send.check` (`SendProvider.examine`) tries everything a send may use and leaves a post there: only the
    person starts it, for a site whose endpoint they build. `examples/blog-endpoint` is such a site.
  - `send.json` (`send/config.ts`: a secret left out of a change is kept unless a setting with `binds` or the command
    changed), `send-tokens.json` (`send/tokens.ts`: one refresh at a time, new tokens on disk before they are used) and
    `send/<artifact id>.json` (`send/records.ts`) are in the home folder, mode `0600`. Records outlive a move to the trash.
    They go with their target, and at the daemon's start when the artifact is in neither place (`prune`).
  - A record also holds `left`: files that a send put at WeChat or a site, by their fingerprint, written as each arrives
    (`SendContext.left`) and kept for 7 days. The next send of that artifact there uses them, after a look whether each is
    still there (`isThere`: `HEAD` without the token, no redirect). They are dropped when a send ends well (the post's own
    record has them then) or `uncertain`, and when the target's address or account changes. An address with a secret in it is
    not written.
    `SendScrubber` (`send/scrub.ts`) takes the keys and tokens out of answers, events and the log.
  - Sign-in (`send/signin.ts`) is OAuth with PKCE. `send.callback` is another site sending the browser back, so it is the
    one route without the origin check: its `state` works once, for ten minutes, on this computer's own address only. It
    is not in `browserRoutes`, and `send.signin` is refused over HTTPS owner access.
  - `SEND_LIBRARY_ROUTES` (`sendCall` in `daemon.ts`): `send.set`, `.remove`, `.test`, `.check`, `.signin`, `.signout` and `.agent` refuse an agent's
    session at every access level (`PersonAct` `send-targets`); `.upload` is delegated as sharing is (`send`). `agentSendsTo`
    is the one rule for `.start` and `.cancel`, the tool and the command line, and a target's view carries its answer as
    `agent`: `draft` (a send there only makes a draft in the person's own account, `sendsDraftOnly`: a known provider that
    `leaves` a `draft`, never a program that says so), `access` (`agentAccess` lets agents share), `allowed` (the person
    turned on `agentMaySend` for this target with `.agent`) or `refused`. The service asks (`SendCaller.permit`) with the
    target as it is when the send begins. `applySendSet` keeps `agentMaySend` as it keeps a secret: another account or
    program drops it. A page names pictures by reference only, a process with the token by path too. Each write has an `audit:`
    line. The Shell asks `send.facts` of every artifact with `probe=1`: one that cannot be sent is then answered
    `{unsupported}`, not refused, so its console stays clean. The streams get `send/progress` and `send/changed`. A running send keeps the daemon from idling out or switching
    runtimes.
  - The `Artifact` description and the unified skill direct agents to `Artifact read {url}` for an existing local doc.
    Its `send_targets` summarizes compatible targets, including those that need permission, with `send_hint` for the
    next step. Both the summary and the form check the session's `modify` permission as well as the target's grant.
    Reading does no export and runs no target program. `Artifact call send` with empty arguments gets
    the full fields and can refresh program descriptions.
  - `Artifact call send` (`Tools.sendOp`) is the daemon's own action, as `media` is, and `open-artifacts send`
    (`cli-send.ts`) the command line. Both keep the fields of the send they replace when they leave them out. A site
    answers `unsupported`. Artifact's `openWorldHint` is set when there is a target agents may send to.
- **Pages and connectors** (`packages/daemon/src/page-mcp.ts`, `PageMcpService`): one `ConnectorsHost`
  (`packages/server-sdk/src/connectors/`) for the computer, over `<home>/connectors.json`. Type servers reach it through
  the Type API (`mcp.tools`, `mcp.call`; `DaemonConnectors` in `connectors/daemon-connectors.ts` forwards `_api/mcp/*`,
  and a daemon without the routes, `not_found`, hands the server its own host from then on), so Data's connectors run
  once. A page's `use("mcp")` (declared `capabilities.mcp.servers: [{ server, tools }]`, checked by
  `mcpDeclarationProblem` at publish, which also notes declared connectors this computer lacks) is a thin module in the
  page (`frame/client/mcp.ts`) over a lazy inner-shell script (`frame/client/mcp-shell.ts`: the cache, sharing of
  identical read-only calls under way, watches with at least 30 s between polls, paused while hidden, 64 per view).
  The inner shell asks frame-host's `/api/frame/mcp/{call,tools,describe,state,app}` (`frame/mcp-relay.ts`: shape,
  declaration, broker generation, snapshot views), which relays to the Type API `mcp.page.call` (NDJSON of
  `McpStreamEvent`: `wait`, `ask`, `done`, `error`), `mcp.page.tools`, `mcp.page.describe`, `mcp.page.state` and
  `mcp.page.app` (the page a tool shows its answer in, an MCP App's `ui://` resource, and the other `ui://` resources
  that page reads: only for a declared and granted tool, counted with the calls, 10 MB each). The
  daemon checks in order: declaration (`not_in_manifest`), server (`server_not_found`; `host:<name>` with no lending
  adapter is `server_not_connected`, before any question), a "Don't allow" for this view, the per-artifact grant (a
  question on the Library stream, `mcp/ask`, answered by `grants.answer` with `remember`; a watch fails
  `consent_required`), then a confirmation for a tool not marked `readOnlyHint: true` unless remembered (`always` per
  tool, or all declared tools; a watch fails `approval_required`), the call, and a count in `connector-usage.json`
  (`mcp/used`; `usage.summary` gives `connectors`). The Shell's `ConnectorsDialog` answers the questions and the AI
  models panel's Connectors section (`ConnectorsSection`) shows counts and revokes (`grants.revoke` with `server`).
  `host:<name>` goes to a WebSocket adapter with `caps.mcp` (feature `mcp.proxy`, `HarnessHub.mcpProxies`/`mcpCall`),
  the artifact owner's app first: `mcp.listTools` (15 s, kept per connection), `mcp.callTool`
  (`HARNESS_MCP_CALL_TIMEOUT_MS`), `mcp.cancel` on abort or timeout. The stdio bridge forwards them when its caps
  declare `mcp`; `doctor --session` lists the cap and warns when the daemon lacks `mcp.proxy`. A hosted site still
  stubs `mcp` (`server_not_connected`), as does a page whose declaration names no tools.
- **An editor asks the person's model** (runtime contract 1.5.0, `packages/runtime/src/sample.ts`): `use('sample')`
  gives the page's `sample` function (`.json`, `.limits`, the `{code, message, text?}` rejection, `onText`, `signal`,
  tools) plus `state()` and `request()`, built over a `SampleTransport`
  (`start`/`toolResults`/`cancel`/`readLimits`/`readState` and `onEvent`). The local provider's transport is HTTP to the type server (`_api/sample` NDJSON, `_api/sample/tool`,
  `_api/sample/limits`, `_api/sample/state`); under the Shell, the broker carries the same methods (`BROKERED_METHODS`)
  and `cap_ev` events, and the page keeps the reply timers. `start` resolves with the stream's last line, so codes
  and `text` cross the broker unchanged. The type server (`packages/type-server/src/sample.ts`) checks a call with
  frame-host's `sample-relay` and relays it to the Type API as `runtime: 'editor'`, `images: false`; the routes are
  the owner's only (403 `not_granted` otherwise; `stores.sample` is set only for the owner) and not served when a
  cloud host embeds the server. `type.sample.state` answers the grant lookup without asking, so a background ask
  never opens the consent dialog. `request()` (what the person just did, such as Sheets' `.xlsx` chart descriptions) asks
  without a model call: under the Shell the broker sends the Shell's `sample_permission` (`op: 'request'`) and reads
  `sample_permission_r`, as a page's `permissions.request("sample")` does; with no Shell, or one that cannot ask, it is
  `state()`. Consent, usage and the Shell's badge are the page path's. An older type server
  (no `stores.sample`) or Shell (no grant) gives `null`. Sheets wires its `AgentSampler` to it.
- **Link cards show what they open** (runtime contract 1.9.0): `artifact.info(links)` answers the title and type
  of the artifacts that links point at, by each link as given. The type server serves it as `_api/artifact-info`
  (`stores.artifactInfo`, the owner's only, not when a cloud host embeds the server) and asks the daemon's
  `type.artifact.info`, which reads a link as an `open-artifacts://artifact/` address, a page on this computer
  (`/a/<id>` at any port), a remote address or a folder (`packages/daemon/src/linked-artifacts.ts`). Under the Shell
  the grant's `config.info` says whether the page gets the method. Editors follow their link cards with editor-kit's
  `watchLinkedArtifacts` (up to 200 links at once, again after a minute away; a host that answers `not_granted` or
  `not_found` is not asked again).
- **Versions have names** (runtime contract 1.10.0): `history.rename(n, name)` names a version, and `""` takes the name
  away. The type server serves it as `POST _api/history/rename`, for the owner and editors (403 `not_writer` for anyone
  else), and keeps the name on the version (`packages/type-server/src/history.ts`). A version with a name or a note
  takes no later changes, and is removed for age only when every other one has either.
- **A page knows whether outsiders are let in** (runtime contract 1.11.0): `artifact.outsiders()` and `onOutsiders` say
  whether a share link is on, or a guest has ever changed the artifact (`guestsWrote` in its sharing file, never taken
  back). Told to the owner's pages on this computer only: the session's `outsiders`, then an `outsiders` event. A
  whiteboard gives a connected page none of its content while it is true.
- **A page can find and picture other artifacts** (runtime contract 1.12.0): `artifact.search(query, {cursor})` answers
  the artifacts the person can open whose title has the words, latest first; Slides asks it when someone adds a live
  artifact. `artifact.picture(link, {width, height, scale, timeoutMs})` answers a PNG of the artifact a link names, which
  the host takes with its own headless Chrome from what is saved; Slides puts it in downloads and prints in place of a
  live frame. `search` is there for the owner and editors where the host keeps such a list, `picture` for the owner on
  this computer; free pages have neither.
- **A refused call says which rule refused it**: a type's data action can answer with a `refusal` word beside `code` and
  `message` (a Sheet's `unknownSheetName`, `answerTooLarge`). It passes through the daemon's Artifact tool
  (`OpenArtifactsError.refusal` in `packages/protocol/src/errors.ts`), so a page reads the word and not the sentence.
- **`sample` on a site, with the viewer's key** (`OA_SAMPLE=viewer-key`, the default; `parseSample` in
  `packages/host/src/core/config.ts` and the Cloudflare config): the boot's `cloud.sample` (`{mode, endpoints?}`) tells
  the Shell. The Shell's `models` (`packages/shell/src/lib/models-backend.ts`, the `ModelsBackend` the dialog, the AI
  models panel and Settings → Models use) is the daemon on a computer and, once `setSiteModels` names the account,
  `BrowserModels` (`lib/browser-models.ts`, a lazy chunk) on a site: model-gateway's browser-safe pieces
  (`applyModelsSet`, `allowGrant`, `UsageBook`, `ConsentHost`, `SampleLimiter`, `testSource` with `reach`) over
  `localStorage` (`oa.models.v1:`, `oa.grants.v1:`, `oa.usage.v1:` + account or `anon`; a tab-only key in memory), and
  the provider called with `fetch` from the app origin. Frame-host gives a page `sampleBy: 'shell'` (no
  `env.sample`, no stub); its inner shell hands each method to the outer Shell (`sample_call`, protocol `shell.ts`) and
  passes `sample_ev` back, so the key never enters the page, the inner shell or the server; with no outer Shell the call
  answers `capability_disabled`. An editor's `sample` goes through the cloud broker (`cloudProvider` with
  `editorSample`, `shell/site-sample.ts`). The app origin's `connect-src` adds `OA_SAMPLE_ENDPOINTS` or `https:`
  (`sampleConnectSrc`); a page host's CSP is unchanged. Sign-out (`signOut` in `components/Account.tsx`) removes the
  account's keys. `OA_SAMPLE=off`: no `cloud.sample`, and a page's `sample` is stubbed `tools_unavailable`. A type's
  server-side `sample` stays refused on a host.
- **The home page and its settings** (`homePage` and `UI_PATHS` in `packages/daemon/src/daemon.ts`,
  `packages/shell/src/home/library/`): the daemon's `/` (and `/index.html`) serves the library page, the same build as
  `/_open-artifacts/home/library/` (`LIBRARY_PATH`), and `/_open-artifacts/home/` redirects to `/`; the older home
  bundle (`dist/daemon/home/index.html`, `packages/shell/src/home/main.tsx`) is now only a site's home page: the same
  library page on the site's API (below), or a site type's page. The
  page's settings view (`packages/library-page/src/settings/`) calls only the Library API routes in `SETTINGS_ROUTES`
  (`packages/library-page/src/library/settings-routes.ts`: `models.*`, `grants.*`, `usage.summary`, `runtime.status`,
  `runtime.check`, `runtime.update`, `runtime.policy`, `runtime.restart`, `types` and `types.*`, and Templates'
  `marketplaces` and `marketplaces.*`, each with its method),
  through the host's `PageEnv.settings` (`SettingsApi.call(route, { query?, body? })`): the daemon's page fetches them
  same-origin (`daemonSettings` in `packages/shell/src/home/library/page.ts`, triggering one initial `runtime.check` on
  first entry plus the 24-hour check cadence, and offering Check for updates, update mode `auto`/`prompt`/`bundled`, and
  immediate **Restart now** via `runtime.restart` in both the version dialog and Settings → About); the DSH plugin
  through its `/api/open-artifacts.artifacts.settings` proxy (`plugins/dsh/src/server/routes.ts`, which refuses
  `runtime.update`, `runtime.policy` and `runtime.restart`: the runtime is updated with the plugin); Desktop over IPC
  (`library:settings`, `apps/desktop/src/library.ts`, which refuses `runtime.update`, `runtime.policy` and
  `runtime.restart` from the page too: the app manages the runtime it carries through `desktop:runtime-do`). A host
  forwards a name only
  when `settingsRouteOf` knows it, with the table's method. On the daemon's page the address follows the view
  (`#settings/<section>`; `#models` opens Models), so the browser's Back button returns to the library. A site's page
  does the same; `siteSettingsHash` (`packages/shell/src/home/site-library.ts`) turns its older `#types` and `#trash`
  into `#settings/types` and `#settings/trash`.
- **The list of all artifacts** (`artifacts`, `R.artifacts` in `daemon.ts`; `packages/daemon/src/one-pass.ts`): the
  daemon answers every page and editor from one thread, and opening an artifact makes each open library page ask for the
  list again, so its views are made in turns of 12 ms (`viewsInTurns`) with other requests answered between them. What
  the views share (the installed types, harness profiles) and what one view asks for several times (its record, its
  thumbnail, its page's head) goes through `onceAPass`: read from disk once a list, and every time outside one. A new
  read that `artifactView` repeats for each artifact belongs there too; its answer is shared, so nothing may change it.
  The Shell asks for the list only when the title menu opens (Switch artifact), not as the page loads.
- **Library folders** (`packages/protocol/src/folders.ts`, `packages/daemon/src/folders.ts`): how the person organizes
  the library, apart from where an artifact's files are (`ArtifactRecord.root`, which filing never touches; "folder"
  alone is the artifact's folder on disk, hence `folderId` and `folders.*`). `FolderStore` keeps every folder as a
  `FolderRecord` in `<home>/folders.json` (`{ version: 1, folders }`, written whole by `writeJson`, reread when the
  file's mtime or size changes; a file that cannot be read means no folders and is renamed to
  `folders.json.broken-<time>` before the next write), and an artifact names its folder with `ArtifactRecord.folderId`
  (`ArtifactView.folderId`, which reads `null` for a folder that is gone, as does an artifact in a deleted folder).
  Every call reads, checks and writes before it returns, so two requests cannot interleave. The rules (`folderName`,
  `moveRefusal`, `FOLDER_LIMITS`: 8 levels, 1,000 folders, 1,000 folders in one, 200 code points) are the protocol's,
  shared with the pages, and every walk of the tree stands bad data (a `parentId` naming no folder is the top level, a
  cycle is walked once). The Library API routes `folders` (GET: `FoldersResponse`), `folders.create`,
  `folders.update` (rename, pin, `etag`), `folders.delete` (`contents: 'up'` moves what it holds to the parent first;
  no artifact is deleted) and `folders.move` (an artifact or a folder; `from` is checked) answer refusals with
  `FOLDER_ERRORS` (400 `folder_name_invalid`, 404 `not_found`, 409 for the rest; `statusOf` in `daemon.ts`), and a
  write of `folders.json` emits `folders/changed` on the Library event stream and, as a `HarnessEvent`, to subscribed
  adapters. `artifacts.create` takes `folderId` (checked before anything is made) and a duplicate keeps the original's. The `Artifact` tool works with library folders on both hosts, with one shape: `list` rows carry `library_folder` (`{id, path}`), `list {scope: "folders"}` gives `{folders: [{id, name, path, parent, shared}]}`, `move {url, library_folder: fld_… | "top", from?}` files one artifact (`LIBRARY_TOP`; `from` is the route's `from`, a mismatch `moved_elsewhere` with `current.library_folder`), and a create (`publish` without `url`) takes `library_folder` (`ArtifactArgs.library_folder`), checked before anything is made (`not_found`). `publish` with `url` refuses it (`invalid_argument`, fix: `move`). On this computer (`packages/daemon/src/tools.ts`: `moveToFolder`, `libraryFolderOf`; wired in `daemon.ts` as `libraryFolders` and `moveToFolder`) a tool move is an agent's `folders.move`: never previewed, never sent, so what joins a shared folder waits. On a site (`packages/host/src/core/mcp/tools.ts`: `#move`, `#folderMayTake`, `#folderViews`) only the owner moves, the folder must be one the person sees and may file in (`checkArtifactMove`), the path is made of folders the person sees (`folderViews`), and a move or create that `movePreview` says changes access is refused with `not_granted` and a fix sending the person to **Move to**; `REMOTE_NOTE` says so. Agents make, rename, delete and share no site folder. The DeepSeek Harness plugin sends it in the prompt it gives the agent when New is used on a folder's page of a session-less library (`promptFor` in `plugins/dsh/src/client/page-host.ts`, the `prompt.folder` words); the daemon's page and Desktop call `artifacts.create` with `folderId` themselves.
  `FolderView.can`, `shared`, `role` and `owner` are there for a site's library; this computer's allows everything but
  `share`. The library page gets them through the optional host interface `PageApi.folders` (`FolderApi`:
  `list`, `create`, `update`, `remove`, `move`; without it the page lists every artifact flat and shows no folder), and
  `PageHost.create(type, into)` / `folderLink` for New in a folder and Copy link. The daemon's page wires them to the
  routes and keeps the folder in the address (`#folder/<id>`, `hashOfFolder` in
  `packages/shell/src/home/library/page.ts`). The user guide is `docs/library.md`; `e2e/library-folders.test.mjs` drives it.
- **Folders shared from this computer** (`packages/protocol/src/folder-shares.ts`, `packages/daemon/src/folder-shares.ts`,
  `cli-folders.ts`): a `FolderRecord` also keeps `description`, `home`, `source` (a project or a session), `follow`
  (`suggest`, `auto`, `off`), `dismissed`, `shares` (by site: `FolderShare`) and `ended`. `FolderStore.view` adds the
  rule-derived fields (`shared`, `sharedBy`, `home` through `folderHomeOf`), and `FolderShares.extendView` (wired as
  `FolderStore.extend`) the share state (`shares` with `behind`, `behindBy`, `unsent`, `suggested`, `can` `share`). A
  share covers the folder's tree minus `excluded` (`folderShareContent`). To a share service (`snapshot.folders`) it
  uploads each artifact not there as a share with `visibility: 'folder'` (shared through the folder, with its own page
  like any live share; through `WebShareHub`, so the artifact's `share` is that share), asks `WebShareHub.previewSoon`
  for those it uses as they are (a missing preview goes to their live revision), and sends the tree with `WebShareClient.createFolder | patchFolder | putFolderItems |
  deleteFolder`, forgetting the shares the service answers `revoked`; to a live site (`hello.features.folders`, the
  `share` scope) it publishes the artifacts not live there (`LinkHub.publish`) and sends `LinkFolderPut` through
  `LinkHub.foldersClient` (`putFolder`, `stopFolder`, `folderShareView`, `changeFolderShare`). Each send records
  `members` and `sent` (`folderSentOf`), so `folderSentBehind` says when a share is behind. The routes `folders.share*`
  go through the same origin check as `shares.*` and refuse writes to `X-Open-Artifacts-Agent`, each an `audit:` line;
  progress is `folders/progress` on the Library event stream. `folders.move` previews (`movePreview`, a sha256
  `digest`) a person's move that joins or leaves a share (`folderMoveShares`), answering 409 `move_preview_required`
  with the preview; confirmed, `moved` pushes the lost shares at once and, with `publish` (the library page's Move and
  share and the command line always send it), the gained ones. A person's
  change to a folder with `auto` on schedules a send after `OPEN_ARTIFACTS_SHARE_AUTO_MS` (30 s); an agent's is never
  sent. The store's removal pushes every share holding the artifact (`trashed`), `artifacts.restore` pushes it back
  (`restored`); `Tools.created` lets a `follow: 'auto'` folder file a new artifact. `Shares` asks it for
  `ShareTarget.folders` (`foldersOf`); a snapshot's link is its own (`Shares.snapshotLink`) whatever its `visibility`,
  and an artifact's stop leaves it out of the folders (`excludeEverywhere`, `WebShareHub.shareEnded`): there is no
  keeping it in them (`shares.stop` refuses `keepInFolders`, `shares.settings` refuses `visibility`). A share found taken down is left out of the snapshot
  folders at its endpoint (`leaveOut` answers them, kept on the ending); taken back, `shareBack` puts it in again and
  pushes those folders, and each snapshot send first asks about what it left out so (`recheckLeftOut`), so a send never
  drops, and the service never revokes, a share restored meanwhile. `Artifact list` rows carry `library_folder`
  (`FolderStore.pathOf`), on a site too. The test share service with folders is `packages/daemon/test/fake-share-folders.ts`.
- **Personal default on a site** (migration 19). Only a person's save to `folders.default` writes a choice to
  `default_folders`. A matching `OA_GROUP_FOLDERS` entry can suggest a destination. The site's top-level upload
  and Link's first individual publish send `useDefaultFolder=1`. A site MCP creation uses the default when
  `library_folder` is absent. `default-filing.ts` checks current access and any sharing guard before conditionally
  filing a still-new artifact. The portal's `artifacts?folder=` filter uses the list's existing folder roles.
- **Default design systems** (`packages/protocol/src/design-systems.ts`; site: migration 20, `packages/host/src/core/design-defaults.ts`;
  this computer: `packages/daemon/src/design-defaults.ts`, `folders.ts` `designSystemOf`). Three levels, the first
  that applies wins: a folder's (`folders.design_system`, inherited by the folders under it, `inheritedDesignSystem`),
  the person's own (`default_design_systems`, one row a person; `design-systems.json` in the Open Artifacts folder on
  this computer), and on a site the site's (the `site` key `design.default`). Nothing is cleaned up when a system goes
  away or moves: every read checks it is a live design system, filed in the folder's chain (`folderChainIds`) for a
  folder's, openable by the person, and for the site's open to everyone (`generalAccess` `public` and
  `OA_PUBLIC_ACCESS`); a hard delete drops its rows. `folders.update` takes `designSystem` (owner and editors, only a
  system filed in the chain: `design_system_invalid`) and `FolderView.designSystem` is `{id, title, from}`;
  `design-systems.default` (`GET`, `POST {id, level: 'you' | 'site', on}`) sets the person's (and, for a site admin,
  the site's: `design_system_not_everyone` when not open to everyone) and is refused to agents. `ArtifactView` carries
  `designDefault {you?, site?}`, the Share panel `ShareCloudView.siteDefault {on, canSet, everyone}`. The `Artifact`
  tool's `list {type: "design-system"}` and quickstart's `related` put the one that applies first with `default:
  "folder" | "you" | "site"` (`withDefaultFirst`), for `library_folder` or, without it, the person's default folder on
  a site and the top level on this computer; `list {scope: "folders"}` adds `design_system {url, title, from}`.
  The audit actions are `folder.design_system` and `design_system.default`. `e2e/site-design-defaults.test.mjs` and
  `e2e/library-design-defaults.test.mjs` drive it.
- **Automatic sync of an installed design system** (`packages/type-server/src/auto-sync.ts`, the `system-copy` route's
  `auto-on` and `auto-off`): off by default, set per artifact and installed system. The setting is in the artifact's
  `_agent/design-systems.json` (who turned it on, the system it is for, the SHA-256 of each file as the last sync left
  it), where pages, a site's agents, a linked computer and an import cannot write: it syncs with that person's access.
  It runs when a page's event stream opens, and while one is open once the system has not changed for ten seconds
  (`systemSettleMs`): a host calls `TypeServer.systemChanged(id)`, on this computer the systems are looked at. A pause
  (`edited`, `files`, `access`, `site`) is worked out each time, never kept. On a site `TypeServerHosting.personOf` and
  `systemSourceFor` name the person and look their access up, to both the artifact and the system, at every sync, and
  again once the system's files are read and before any is written, so what is written after they lose it is never
  copied; the Node host calls `systemChanged` on every `artifact-touched`, and on Cloudflare a room says which systems
  it follows (the hub's `POST /systems/follow`) and the hub calls it (`system-changed`) when one is touched. An artifact published
  from this computer is synced by its site alone.
- **Library folders on a site** (migration 14; `packages/host/src/core/catalog/folders.ts`, `authz/folders.ts`,
  `app/folders.ts`, `app/folder-share.ts`): the same route names and shapes, answered per signed-in person (`folderAsker`).
  `folders` holds each person's tree (one owner a tree: a folder an editor makes in someone else's is the tree owner's,
  `created_by` says who), `artifacts.folder_id` the artifact's place, and `folder_grants`, `folder_links`,
  `folder_guests` and `folder_pins` the sharing, shaped as the artifact's `grants`, `links` and link members so no
  query over those by `artifact_id` changes. `folderRoles` (`authz/folders.ts`) gives a person's role on a folder: the
  tree's owner and site admins are `owner`; anyone else the highest of the folder's and every ancestor's shares
  (`grantMatches`, as an artifact's, skipping a share of a kind `OA_SHARE_PEOPLE` has turned off: `peopleKindOn`) and
  the folder links they opened while the link is on and the folder's general access is `link` (capped at
  `linkMaxRole`); a guest of the folder's link (below) has that link's role on the folder's subtree on the same
  conditions, and while `OA_GUESTS` is on; link guests of an artifact and anonymous visitors have none. `folder.share` refuses a kind that is off
  as `artifact.share` does (`peopleKindOff`), and its view carries `people` as the Shell's boot does (`sitePeople`). `explainedRole`
  (`authz/roles.ts`) takes the role on the folder an artifact is in with the artifact's own (the higher; the tree's
  owner is an `editor` of what others put in). Invalidation: every write that changes who may open what raises
  `grants_version` of each artifact in the subtree with one statement (`bumpSubtree`, a `WITH RECURSIVE` over ids, so the
  parameters do not grow with the tree) in the same batch and hands the ids back; the routes then `ctx.access.invalidate`,
  re-check the open pages of the subtree, whatever its size, with `refreshArtifacts` (one `refreshAccessMany` call: the
  Cloudflare hub's queue, or Node's `rooms.refreshMany`, which reads nothing for an artifact nobody has open) and emit
  `access-changed`, and `folders-changed`
  (`folders/changed` on the signed-in people's library streams). The query count stays fixed
  (`app-library-cost.test.ts`, `app-folders-cost.test.ts`): neither the artifact list nor the folder list
  asks more queries as folders are added. `folders.move` asks `movePreview` (people and open links gained and lost through the two chains, a `digest` of
  them; only a real difference asks) and answers `move_preview_required` / `move_preview_stale` with the preview until
  `confirm` is its digest, then asks the guard `folder.move`; `folder.share` (`GET` and `POST`) is the artifact share
  route's shape without settings (its view lists the link's guests to the owner, and `guests` only removes them),
  checked whole (`changeFolderShare`, which every caller hands its guard call), asking the guard `folder.share` with
  `via`; the audit actions are `folder.create`, `folder.rename`, `folder.update`, `folder.delete`, `folder.share`,
  `folder.join` and `folder.move`, and no `share.changed` or `share.invited` event is sent. Migration 15 adds
  `folders.home_artifact` (`folders.update`'s `home`: an artifact directly in the folder; cleared, with an etag bump,
  when it is moved out, trashed or deleted) and `folders.link_key` (unique per owner). **Pages** (`app/folder-page.ts`):
  `/f/:id` serves the home artifact's reading view, or with no home or `?list` the home page with
  `HomeBoot.folderPage` (a folder guest, who has no library, gets a server-written listing); `/f/:id/:item` is the
  reading view, the Shell booted as `/a/` boots it with a server-written rail (`withRail`: the folder's name, All
  contents, a `<details>` tree of what the person can open, a `popover` drawer below `NARROW_PX`, no script); an item
  outside the subtree or not openable is a `302` to `/f/<id>`; no Open Graph tags, a generic title. **Guests**
  (`OA_GUESTS` on): `/s/<token>` of a folder link joins an anonymous visitor by name (`folderGuestVisit`) as a `guests`
  row whose `artifact_id` is the folder id, with a cookie per folder (`oa_fguest_<folder id>`, `__Host-` on https; at
  most `MAX_FOLDER_GUEST_COOKIES` read, `core/auth/session.ts`); `authenticate` takes the page's `folderId`, and with an
  artifact guest cookie too the link that gives more now wins (`guestStanding`). Such a principal is a `GuestPrincipal`
  with `folder`; `sharedRole` gives it the folder role, sessions, page tokens and streams treat it as an artifact's
  guest (the stream's known set is the subtree). Deleting the folder or resetting its link removes its guests. A
  signed-in person joins with a `folder_guests` row (`folderLinkVisit`). **Discovery** says `live.folders` (`max` from
  `FOLDER_LIMITS.folders`, `sign_in: true` when guests are off; a plugin's `capabilities.live.folders` is capped the same
  way). **The Link** (`core/link/folders.ts`, `LINK_FOLDER_ROUTES`, `share` scope, `hello.features.folders`):
  `link.folders` puts a computer's folder whole, found by owner and `link_key` (guard `folder.publish` first; `access`
  only when it makes the folder, through `changeFolderShare` with `via: 'link'`; subfolders by key within the root's
  subtree, a key used elsewhere 409; subfolders no longer sent deleted with `contents: 'up'`; items filed with no
  preview to confirm, the guard `folder.move` and an audit entry when access changes; `remove` names artifacts the
  computer took out, each moved to the top level by the same path while it is the caller's own and in the subtree
  (trashed or not; any other id skipped silently); 201 when made);
  `link.folders.stop` makes it restricted, removes its shares, turns its links off and forgets the keys of its subtree;
  `link.folder.share` is the Share route for the caller's own folders. Both routers register all of it
  (`app/routes.ts`, `packages/host-cloudflare/src/site.ts`, `AGENT_ROUTES` in `host-cloudflare/src/agents.ts`). The site's home page is
  the library page: `SiteHome` (`packages/shell/src/home/components/SiteHome.tsx`) mounts the whole `ArtifactsPage` on
  `siteApi` (the page's routes over the Library API, `site-library.ts`) and `siteHost` (opening, `folderLink`, `shareFolder`),
  with the site's name as the title (`siteWords`), Upload (button and drop) and the account (or Sign in) in
  `headingTools`, and the site's links (`siteLinks(…, 'home')`) at the foot of the window. Its Settings
  (`siteSections`, `siteSettings`) are the site's own sections in `settingsSections` (Types and Trash,
  `components/SiteSettings.tsx`) and, when the site lets viewers use their own key, the shared Models, Access & limits
  and Usage sections on the browser-kept model routes (`SettingsApi.browserKeys`); someone not signed in gets no
  Settings and no folders. It keeps `/f/<id>` and the page in step (`folder-address.ts`), and `FolderShareDialog` draws the Share dialog with the
  Share panel's own parts (`packages/shell/src/components/CloudShare.tsx`, which `SharePanel` uses too; what the one
  Copy link copies, and which roles its picker lists, is `copyPlan` in `packages/shell/src/lib/share-link.ts`).
  Not built: public folders and folders in the site's MCP tools. The user guide is `docs/library.md`; `e2e/site-folders.test.mjs` drives
  it.
- **Starting without an agent** (`libraryCall` in `packages/daemon/src/daemon.ts`): `artifacts.create` makes an
  artifact as `open-artifacts-home`, then clears `owner` and `createdBy`; it writes only `.artifact.json`, so `bootOf`
  says `empty` (no `detect` file) and `shellBoot` returns before opening the page, and the Shell shows `EmptyArtifact`
  with the hand-over prompt (`takeOverPrompt`: adopt, build, and ask the person what it should be when neither the
  message nor the title says). It, and the Shell's `takeOverText`, end with `TAKE_OVER_OTHER_HOME`
  (`packages/protocol/src/tools.ts`): an agent whose daemon serves another home has no such artifact, and `adopt`'s
  `not_found` for a well-formed id (`notHere` in `tools.ts`) says so and not to adopt the folder, which would make a
  second record on it whose writes the app's page never sees. What the person types in its "What should it be?" goes before the prompt
  (`withBrief` in `packages/shell/src/shell/model.ts`), as `artifacts.create`'s `prompt` does. The type server's `open` writes its type's starting files when the marker is missing
  (`TYPES[type].scaffold` in `packages/type-server/src/server.ts`): `startBlank` opens the page (`openPage`) for that
  and refuses with `unsupported` when the artifact is still empty after it. `artifacts.create { blank: true }` uses it
  (a refused one leaves no record, and no folder that holds only its marker; with a template, the artifact of its base
  made with it starts from the template's starter, and is started by its base only when the template has none for
  it; `blank` with `start` is refused before anything is made), and so does `artifacts.blank { id }`, the
  Shell's **Start blank** on an empty artifact (its owner stays as it was). `artifacts.open`, `artifacts.preview` and
  `Artifact open` open the page without looking at `empty`, so they write the starting files too. `BUILTIN_START`
  (`packages/protocol/src/library.ts`) is the one list of which built-ins a home page's New starts blank
  (`docs`, `sheets`, `whiteboard`, `slides`, `design-system`) and which it makes as before for an agent (`design`, `data`,
  `motion`, `page`; a Page is never empty); the library page's New menu (`libraryHost` in
  `packages/shell/src/home/library/page.ts`, Desktop's `typeGroups`), and the Shell's `EmptyArtifact` read it, and types people make are made empty,
  for an agent. `artifacts.add { folder }` adds an artifact
  folder on this computer through `adoptFolder` (its `.artifact.json`, else a type's marker files; owned by nobody),
  answers a folder the library has already as it is (its owner kept), and refuses with `conflict` a moved folder whose
  `.artifact.json` id is a record whose folder is gone (that one is relocated instead); it does not go through
  `artifacts.adopt`, which records its caller as the owner. `artifacts.relocate { id, folder }` sets a record's `root`
  only when the folder's `.artifact.json` names the same id and no other record has that folder (`conflict`
  otherwise), after closing its page in the old folder. These routes take writes as `artifacts.create` does
  (`writeAllowed`: a JSON `POST` from the daemon's own origin, or the daemon token) and log an `audit:` line.

- **Artifacts no session owns** (`wake.ts`, `ownership.ts`, `inbox.ts`): a wake of an artifact whose `owner` is empty
  (made on the home page, a folder added) is stored in the `unowned` inbox with its `artifactId`, rendered by
  `wakeMessage` with no word on who gets it; `link.ts`'s `tell` stores its notices there the same way. Nothing reads
  that inbox but `WakeRouter.handOff(id, owner, how)`, which runs when a session becomes the owner: `Artifact adopt`
  (`Tools.adopt`, through the `handOff` option), a write through the tools by a session (`Ownership.judge`'s no-owner
  branch: `Artifact publish` with files, an `ArtifactData` write, a type action whose effect is `write`, or
  `agent.wrote`; only a caller with a session id, never `open-artifacts-home`, through the `claimed` option), and
  `artifacts.assign`. It writes that artifact's messages to the owner's inbox, all of them (neither `WAKE_PER_MINUTE`
  nor the merge window applies: those are `queue`'s), each wake with `wakeHandOffLine` (`made`, `assigned`, or `gone`
  when the record has a `createdBy`; it ends with `wakeSentLine`, the message's `at` or, without one, that the time is
  not known) before it (`withHandOffLine` adds none to a text that
  has one, and replaces the old "original session is gone" opening an older daemon stored), then takes them out of `unowned` (`Inbox.takeWhere`, which rewrites the file through a rename); both writes
  are one synchronous step, so a message is handed over once, and a process killed between them leaves a copy in both
  rather than none. After `adopt` and tool writes the call's own result carries them (`Tools.call` takes the inbox after
  `afterTool`); after `agent.wrote` and `artifacts.assign`, `WakeRouter.deliverWaiting` sends them one by one as a new wake goes
  (live, else back to the inbox with its own `at`, and a nudge); it takes each out of the inbox (`Inbox.takeFirst`) just
  before sending it, so the session taking its inbox meanwhile gets each once, and a process killed during a send loses
  at most that one. `artifacts.assign { id, session }` takes a session key that `harnesses` lists as live, with a
  session id, or one it lists in `recent`: a session seen in the last 24 hours (`sessions.json`) that is not attached,
  of an app whose profile `nudge` can run now (`HarnessHub.recentSessions` with `nudgeReady` in `nudge.ts`, at most 5
  an app, the latest first), one whose background hook listens (`waiting`, `IdleWaits.listening`), or one of an app
  without a nudge that runs a hook turn and used an artifact in the last 24 hours (`running`; `HarnessHub.used`, kept as
  `usedAt` in `sessions.json`). The last two take the artifact at once: their hook hands over what waits. For another the nudge command is run and awaited first, with `handOverPrompt` as its
  text (`takeOverPrompt` for an empty artifact, else adopt and read it first); only when it succeeds is the session
  made the owner and `handOff` run, so what waited is in its inbox for the turn that was started; a failed command
  answers 502 `unavailable` and changes nothing. It refuses an artifact that has an owner (`conflict`) unless the
  request says `move: true` (the person picked another session in the Ask pane): the owner changes, and the store's
  `owner` event has `WakeRouter.ownerChanged` move what still waited with the session it leaves; picking the session
  that has it changes nothing. It refuses a session that is neither live nor recent (`not_found`),
  and is the person's only: `originRefusal` (the check `types.*` routes use) and any `X-Open-Artifacts-Agent` header
  answer 403 `not_granted`; it logs an `audit:` line. The Shell offers the hand-over in one picker (`HandOver.tsx`: `HandOverPicker`, with
  `handOverChoices` in library-page's `hand-over.ts`, which the start form shares and `shell/model.ts` re-exports; it
  reads `harnesses`): the live sessions (`artifacts.assign`), then the connected apps whose adapter says
  `caps.sessions.start` and the apps `harnesses` lists in `starters` (`artifacts.start`, one entry per app), then the
  apps opened with the message typed in (`mode: "link"`, below), then the `recent` sessions (`recentSessions`: named by
  the app, then the session's title, else its folder, else the start of its id, with when it was last seen;
  `artifacts.assign`), under a heading each when more than one kind is offered; the picker starts on the first live
  session, else the first app, else the first link, else the latest recent session. It names the
  connected agent apps that offer neither (an adapter with `caps.tools` and no live session), for the prompt to be
  pasted there. For an app whose adapter also says `caps.sessions.models`, the picker reads `harnesses.models`
  once the app is picked and adds a model picker and, for a model with efforts, an effort picker (`modelPick` and
  `modelGroups` in `hand-over.ts`: the person's last choice for that app, kept in `localStorage` under
  `START_MODEL_KEY`, while still listed, else the app's default; an app that names none gets a **Default model**
  option, `offersAppDefault`, which sends no model); what is picked goes out as the
  `model` and `effort` of `artifacts.start`, and **Hand over** waits for the list. The Ask pane shows the picker
  under its message box for any artifact no session owns, in place of **Send** (`AskPane.tsx`): what is in the box
  goes with the artifact, and Enter hands over too (`submitRef`); with nobody to pick, **Send** stays, what is sent
  waits, and a written artifact's pane offers `takeOverText` to copy (`TakeOverPrompt`). An empty artifact shows the
  picker on its own page as well. Once a session owns the artifact, the pane keeps the picker beside Send whenever
  there is someone else to pick (`stay` of `HandOverPicker`): it starts on the owner ("current session"), where the
  button is the form's Send, and any other choice hands over with `move` (`handOver` in `shell/actions.ts`: the
  artifact moves first, then what is in the box is sent, so it goes to the session picked). The empty page is `EmptyArtifact` in
  `Stage.tsx`): `handOver` in `shell/actions.ts` sends what the person wrote before the boot's `prompt` (`withBrief`)
  with the artifact, as `artifacts.ask` first, so it waits in `unowned` and is handed over by the assign, or as the
  `text` of `artifacts.start`; the pane's log keeps only what the person wrote. Once a session owns the empty artifact
  the page says so and looks for its first file (`checkWritten`: on `artifacts/changed` and every 2 s while the tab
  shows, it asks `artifacts.boot` again and shows the page when the boot is no longer `empty`). The Ask pane opens by
  itself, before the first paint, only beside an empty artifact no session owns in a view at least 768 px wide
  (`askOpensByItself`); the person closing it there is kept in `localStorage` (`open-artifacts-ask-closed`) until they
  open it on one again, `?ask=1` opens it and `?ask=0` keeps it closed. A pane the Shell opened leaves the focus on the
  page. Opening, editing or commenting from the Shell or the home page never changes an owner.

- **Images in the Ask pane** (`ask-attachments.ts` in protocol and daemon, `AskImages.tsx` and `ask-images.ts` in the
  Shell): a message takes up to `ASK_ATTACHMENT_MAX` (4) PNG, JPEG, GIF or WebP images of at most
  `ASK_ATTACHMENT_BYTES` (20 MB), picked, pasted (`pasteHasWords`: a paste whose text is more than the files' names
  is words) or dropped, on the local daemon's Shell only. Each one goes to the daemon as it is added
  (`artifacts.attach?id&name`, the raw bytes as `application/octet-stream`, which `writeAllowed` lets through for this
  route only; refused from another origin and with the agent header): the daemon reads its type from its bytes, makes
  its name safe (`askAttachmentName`) and keeps it in the artifact's agent channel,
  `<root>/_agent/attachments/att_<16 hex>/<name>`, which the folder watcher ignores (writing there does not reload the
  page) and nothing exports, shares or syncs. `artifacts.ask` and `artifacts.start` take the ids (`attachments`,
  `askAttachmentIds`; only ids of that artifact); `WakeRouter.ask` queues them as the request's `attachments`, which
  `queue` keeps only for its own Ask (`ownAttachments`: a page's or site's request loses them), so a wake carries
  `source.requests[].attachments` (`name`, `type`, `path`; feature `wake.request.attachments`) and the agent's text
  names the paths (`attachmentLines`), as does a started session's first prompt. Sending marks an image `.sent`;
  `sweepAskAttachments` removes one never sent after `UNSENT_ATTACHMENT_MS` (a day). The request ledger
  (`requests.ts`) keeps only the names (`images`), which `request/state` and the artifact's `requests` carry for the
  pane's log (`appendSent` joins them to an entry the host listed first). A message with an image still being kept,
  or without words, waits (`askImagesHold`).
- **The Ask pane's width** (`ask-width.ts`, `AskEdge.tsx`): the pane's left edge is a `separator` that drags it from
  `ASK_WIDTH_MIN` (360 px) to `askWidthMax` (720 px, at most three quarters of the window), takes the arrow keys
  (Shift for bigger steps), Home and End, and goes back to 360 on two presses within `DOUBLE_PRESS_MS`; the drag covers
  the page from the press so the artifact's frame cannot take the pointer. The width is kept in `localStorage`
  (`open-artifacts-ask-width`) for every artifact and follows other tabs (`storage`).
- **A finished boot reads its record again** (`finishBoot` in `shell/actions.ts`): a record read while the boot was
  pending belongs to that boot and is dropped when it is replaced (`readDetail`), so the finished boot asks again;
  otherwise the pane would show no owner, and Enter would hand over, until something else changed.

- **A new session for an artifact no session owns** (`daemon.ts` `R.start`, `HarnessHub.sessionStarter`/`startSession`):
  an adapter that says `caps.sessions.start` in `hello` (the kit: a `startSession` callback; kept in a reported
  profile by `validCaps`) is listed by `harnesses` in `adapters[]` like any other, also with `sessions: []`.
  `artifacts.start { id, adapter, text?, model?, effort? }` (`StartSessionRequest`) is the person's only, with the same two refusals
  as `artifacts.assign`; it refuses an artifact that has an owner (`conflict`, unless `move: true`, as there) and an adapter id that is not a
  connected WebSocket adapter with the cap (`not_found`). The daemon calls `session.start { text, artifact }` on that
  connection (feature `session.start`, `SESSION_START_TIMEOUT_MS`): `text` is the person's text (`askRequestText`)
  followed by `takeOverPrompt` unless it names the artifact's link already, or the prompt alone. `started: false`, an
  adapter error or a dropped connection answers `unavailable`/`disconnected` (502), no answer `timeout` (504), and
  nothing changes. With a `session` in the answer the daemon remembers that session (`HarnessHub.remember`, so it is
  not gone before the app attaches it), makes it the owner and hands over what waited as `artifacts.assign` does
  (`handOff(…, 'assign')`, `deliverWaiting`); without one the owner stays empty until the new session calls `adopt`,
  as the text tells it to. An artifact a session took while the app was starting stays with that session. The stdio
  bridge forwards `session.start` when the host's caps declare `sessions.start`; `doctor --session` lists the cap and
  warns when the daemon lacks the feature.

- **The model of that new session** (`daemon.ts` `R.sessionModels`, `HarnessHub.sessionModels`, `sessionModelsOf` in
  `harness.ts`): an adapter that also says `caps.sessions.models` (the kit: a `sessionModels` callback next to
  `startSession`; `validCaps` keeps `models` only next to `start: true`) answers `session.models {}` (feature
  `session.models`, `SESSION_MODELS_TIMEOUT_MS`, 10 s). `GET harnesses.models?adapter=<id>` asks it and answers
  `SessionModelsResult` (`{ models, default? }`) after `sessionModelsOf` cut it down: at most 200 models with a
  non-empty `id` of at most 200 characters (no whitespace at its ends, no second one with the same id), `label` and
  `group` cut to 200 characters (a missing label is the id), at most 20 `efforts` a model by the same rule,
  `defaultEffort` only when it is one of them, `default` only when it names a model kept (and an effort that model
  offers). An adapter without both caps, a poller, an unknown id, an error or no answer is `{ models: [] }` (200), so
  the person starts on the app's default; the route refuses another origin (`originRefusal`, 403 `not_granted`), a
  `POST` (405) and a missing `adapter` (`invalid_argument`). `artifacts.start` takes `model` and `effort` (trimmed,
  at most 200 characters each): `invalid_argument` for `effort` without `model` and for `model` when the adapter does
  not say `caps.sessions.models`; they go into `session.start` only when given, and into the `audit:` line. The daemon
  does not check them against the adapter's list again: the adapter refuses a model it does not know. The stdio bridge
  forwards `session.models` when the host's caps declare `sessions.start` and `sessions.models`; `doctor --session`
  lists the cap and warns when it is declared without `sessions.start` or the daemon lacks the feature.

- **A new session of an app that has no adapter** (`packages/daemon/src/session-starter.ts`, `startOf` and
  `validStart` in `harness-profiles.ts`, `startByProfile` in `daemon.ts`): a profile's `start` (`HarnessStart`:
  `{ command, args, env?, envFile?, session?, models? }`) is the app's own command line, read like `nudge` only from a
  shipped profile or the person's own (`NEVER_FROM_ADAPTER`; `addUserProfile` checks it). `GET harnesses` adds
  `starters` (`profileStarters`: `{ id: "profile:<harness>", harness, title, models }`, `PROFILE_STARTER_PREFIX`; left
  out when empty) for each profiled harness (`profiledHarnesses`) whose `start` can run now: its program is found
  (`nudgeProgram`) and its environment can be made (`commandEnv` / `commandEnvs`: with an `envFile`, live files ordered
  newest `mtimeMs` first via `liveEnvFiles`, ignoring `EPERM` recycled system PIDs and falling through to the next live
  file when an older/recycled hub fails to connect). A
  harness with a connected, non-polling adapter that says `caps.sessions.start` is skipped: the adapter is asked. The
  Shell's `handOverChoices` merges `starters` into the same list of apps (one entry per app, and an app offered this
  way is not also named as one to paste the prompt into). `harnesses.models?adapter=profile:<harness>` answers the
  models the running app lists when the profile's `start` has `modelsFrom` (`appModels` in `session-starter.ts`: a
  `POST` to a loopback URL filled from the live `envFile`, checked again once filled; `pathValues` and
  `modelsFromAnswer` read ids and labels from the JSON; kept `PROFILE_MODELS_TTL_MS`), else the profile's `models`
  (`profileSessionModels`: no efforts, no default). `artifacts.start` with such an id has the same refusals as for an
  adapter, then: `not_found` for a profile with no `start`, `invalid_argument` for an `effort`, and
  `startProfileSession` checks that the app runs, refuses (`invalid_model`, 400) a `model` neither the profile nor the
  running app lists, and runs the command without a shell (`execFile`,
  `PROFILE_START_TIMEOUT_MS`, 30 s; on Windows only an `.exe`, as a nudge). `startArgs` fills `${text}` (the person's
  text and `takeOverPrompt`) in as one argument and keeps a group with `${model}` or `${title}` (the title made one
  line, at most 200 characters) only when its value is there and would not begin an argument with `-`. An app that is
  not running, a missing program or a failed command answers `unavailable` (502). `startedSession` reads the new
  session's id at the profile's `session` path in the JSON printed: with one, that session becomes the owner as after
  an adapter's `session.start`; without, the session adopts the artifact itself. Shipped: `antigravity`
  (`agentapi new-conversation`, on Windows `language_server.exe agentapi …`, since `agentapi` is a `.bat` there and
  is never run; models from the language server's `GetAvailableModels`, else `flash_lite`, `flash`,
  `pro`). `appHome` in `nudge.ts` is the folder `~/`
  stands for in a profile's `nudge` and `start`: `OPEN_ARTIFACTS_APP_HOME`, else the person's home; the tests point it
  at an empty folder (`scripts/test-env.mjs`, `e2e/lib/target.mjs`), so a daemon under test never offers, wakes or starts a
  session of an app it would find there (a running Antigravity, by its hub file).

- **A new session in an app that hosts several agents** (`packages/daemon/src/host-starters.ts`, `startByHost` in
  `daemon.ts`; `HOST_STARTER_PREFIX`, `SESSION_HOSTS` in the protocol): Paseo and Orca. `HostStarters` asks each
  host's own command line (`hostProgram`: `OPEN_ARTIFACTS_PASEO` / `OPEN_ARTIFACTS_ORCA`, a path or `off`, else `PATH`,
  else where the app installs it, `~/` being `appHome`; Orca on Linux is `orca-ide` first, on `PATH`, then
  `~/.local/bin`, `/usr/bin`, `/opt/orca-server/bin`, then `orca` on `PATH`, `~/.local/bin`, `/usr/local/bin`, never
  `/usr/bin/orca` or `/bin/orca`, GNOME's screen reader) for its agents: Paseo's providers that are enabled and
  `available` (`paseo provider ls --json`, only while `paseo daemon status --json` says `localDaemon: running`, so
  listing never starts its daemon; asked again after 5 s while one is `loading`), Orca's `agent installed` (its JSON
  envelope; no answer while Orca is not running). `GET harnesses` appends one starter per agent
  (`{ id: "host:<host>:<agent>", harness: "<host>:<agent>", title: "Paseo · Claude", models: true }`), waiting at most
  `HOST_STARTERS_WAIT_MS` (1.5 s) for a host with nothing kept; a list is kept `HOST_STARTERS_TTL_MS` (a minute) while
  the command line is the same path. `harnesses.models?adapter=host:…` answers the agent's models (`paseoModels`:
  thinking options as efforts; `orcaModels`: efforts, `isDefault` as `default`, also from an error's `data` when the
  agent's own check failed; none for `capability_unsupported`), kept a minute when there are some. `artifacts.start`
  with such an id takes `effort` too: `HostStarters.start` refuses an id that could read as an option (`HOST_ID`) or
  one not in the kept list (`invalid_model`, 400), then runs `paseo run --no-wait` or `orca agent launch` without a
  shell, every value as `--name=value` and Paseo's message after `--`, in the artifact's `project` folder when it is
  there, else its `root`. Orca answering `selector_not_found` (no workspace contains the folder) adds it with
  `orca repo add --kind=folder` and launches again. Neither prints the new session's id: the session adopts the
  artifact from its first message. The tests set both variables to `off` (`scripts/test-env.mjs`, `e2e/run.mjs`);
  `DaemonOptions.hostStarters` takes a stand-in.

- **An app opened with the message typed in** (`packages/daemon/src/app-links.ts`, `startByLink` in `daemon.ts`;
  `LINK_STARTER_PREFIX`, `HarnessLink` in the protocol; `docs/spec/profile.md#link`): for an app nothing can start a
  session of from outside (Claude Desktop, Claude Code in a terminal, Codex). `linksOf` reads the profile's `link` from
  a shipped or the person's own file only, `validLinks` keeps the list when every link has the shape, and `AppLinks`
  offers one while the system has an app for its scheme (`systemHandled`: Launch Services through `osascript`, `reg
  query HKCR\<scheme>`, `xdg-mime`), kept `LINK_STARTERS_TTL_MS`; `GET harnesses` waits `LINK_STARTERS_WAIT_MS` for the
  first answer. `opensAppsFor` is true only for a loopback request to the daemon's own address that did not sign in from
  another device: the app comes up on this computer's screen. The page checks once more with `platform` (`opensAppsHere`
  in `hand-over.ts`), for a forward that keeps the port. A link whose app has neither the plugin nor the skill
  (`agent-apps/ready.ts`: the driver's `detect` and the skills folders, no program run; a session heard from settles it)
  carries `pluginMissing`: the pickers say so and never pick it for the person. `linkMessage` starts with a line of
  names, so no message begins with `/`. The link is opened without a shell (`systemOpenLink`: `open`, `rundll32
  url.dll,FileProtocolHandler`, `xdg-open`). Nothing changes hands: the record gets `handedTo {id, title, at}` (dropped by the store once there is an
  owner), a waiting start request stays in the `unowned` inbox, and the artifact's page says whom it waits for
  (`Stage.tsx`, `StartRequest.tsx`, `AskPane.tsx`: open it again, another agent, copy the prompt). With `release` (a
  comment the person sends as they pick the app, below) the artifact does leave its owner once the app opened:
  `released()` in `daemon.ts` clears the owner and moves what waited to `unowned`, and `handedTo.from` keeps that
  session's key, so that a write it was still at does not take the artifact back (`Ownership.judge`).
  `OPEN_ARTIFACTS_APP_LINKS` is `off` in the tests, or a program run with the link; `DaemonOptions.appLinks` takes a
  stand-in.

- **Choosing who gets a comment** (`agent_target` in `packages/protocol/src/shell.ts`): the page draws a small button where
  its comment box names the agent, and the Shell draws the menu over the page. `chrome_hello.agentTarget`
  (`AgentTargetOffer`) offers it and carries the words in the person's language, so no editor has them in its own
  language files; it is left out on a site, a shared page, a snapshot, an embed and for anyone but the owner, and a page
  without it sends as before. `waiting` in it (`AgentWaiting`) is what a comment waits for while no session takes it up by
  itself (none has the artifact, or its session does not listen), with the words of the ways to go on: `again` (that
  session, or the app it waits for), `fresh` (a new session), `other` (the menu). On a site the owner has no menu and gets
  `chrome_hello.agentWaiting` alone. The page asks `menu`, `models`, `apply`, `again` or `fresh` and gets one `agent_target_r` each;
  `agent_target_ev` says that a choice reads differently now (its models came). A page never learns a session's key: it
  gets `AgentTarget.pick`, a name only this Shell can resolve, and can only apply what the person picked.
  In the Shell: `shell/agent-target.ts`, `AgentTargetMenu.tsx`. In a page: `createAgentTarget` in the runtime
  (`ShellConnection.agentTarget`), then `collab/agent-target.ts` in editor-kit, which keeps one choice per draft (`new`,
  `reply:<thread>`, `edit:<message>`, `all`); `connectHost` follows it for every editor, `cds/agent-target.tsx` draws it in the
  shared comment views, `docs-editor/src/comments/AgentTarget.tsx` in the docs cards, and frame-host's comment views get
  the Shell's messages through its inner shell. Sending applies first and writes after (`handOver` in
  `collab/comments.ts`): a failure leaves the draft and the owner. A comment still `pending` moves with the
  artifact and is never sent a second time; a reply with no words sends the thread as it is.
  `packages/{runtime,editor-kit,shell}/test/agent-target.test.ts` and `e2e/comment-session.test.mjs` hold it.

- **Opening an existing owner session or activating its app** (`packages/daemon/src/session-open.ts`,
  `POST /api/open-artifacts.artifacts.open_session`; `HarnessOpenSession` in the protocol;
  `docs/spec/profile.md#opensession`): when an artifact has an owner session on this computer (`opensAppsFor`), the
  Shell offers a button in the empty-artifact stage, Ask pane (`OwnerSessionCard`), top-bar working pill, and title
  menu to jump to the session (`openable: 'session'`, via a custom-scheme `${session}` deep link such as Codex's
  `codex://threads/${session}` and Claude Desktop's `claude://resume?session=${session}`) or activate the desktop app (`openable: 'app'`, via macOS `open -b <darwinBundleId>`
  such as Antigravity's `com.google.antigravity`). `openSessionOf` reads only from shipped or user profiles (never
  adapter profiles) and respects `OPEN_ARTIFACTS_APP_LINKS`. Starting a session for a hook-driven app
  (`artifacts.start` / `artifacts.assign` nudge) also calls `HarnessHub.startHookTurn` and `SessionInfos.seed` so the
  Shell immediately shows the session working with its title and picked model, and `Artifact {action: "adopt", url}`
  from a session-less shared MCP bridge preserves `record.owner.session` when already owned by the same harness.

- **Agents' artifacts in Orca** (`packages/daemon/src/orca-open.ts`, for a Remote Orca Server: `orca-ide serve` on a
  machine without a screen, the Orca desktop a paired client): after `HarnessHub.show`'s browser step did not open the
  page (`systemBrowse` is false on Linux without `DISPLAY`/`WAYLAND_DISPLAY`, and for `OPEN_ARTIFACTS_BROWSER=orca`),
  or skipped it and the Desktop step for a session in an Orca pane or chat whose Orca is a server (`HarnessHubOptions.orcaServer`:
  the daemon's `OrcaKindProbe` in `orca-cli.ts` runs `orca status --json` in the session's folder; `orcaKindOf` reads
  `runtime.remoteUpdateSupport.installMode`, `interactive` the app and `…-headless-serve` a server, else
  `app.desktopWindowStatus` `available`/`blocked`; a known answer holds 10 minutes, none 30 s, and the hook route reads
  it as soon as a hook names a pane or chat, so a server with a screen is told apart from the app),
  `DaemonOptions.openInOrca` (default `openPageInOrca`; `null` never) gets the session's `workspace` and the
  `view_url`. Nothing runs when `OPEN_ARTIFACTS_BROWSER` is `none`/`off`/`0`/`false` (`browserOff` in `packages/protocol`,
  which every opener of ours asks: `systemBrowse`, the type servers' `open --browser` and, in its own words, the
  launcher's), for an address that is not
  http(s), a workspace that is not an absolute folder, or no command line (`hostProgram('orca')`). It runs Orca's
  command line without a shell, in the workspace, with the variables of `ORCA_CONTEXT_ENV` left out of its environment
  (those that name a terminal, pane, workspace or machine, such as `ORCA_PANE_KEY`, and those that say which chat or bot
  is calling, such as `ORCA_AGENT_SESSION_ID`: the daemon may have them from the agent that started it;
  `ORCA_USER_DATA_PATH` stays): `tab list --worktree active --json`
  (8 s; a failure ends it), then `tab switch --page <browserPageId>` for a tab of the same artifact on the same daemon
  (host and `/a/<id>`), else (or when the switch fails) `tab create --url <view_url>`, both `--worktree active --json
  --focus` (15 s; asked again without `--focus` when this Orca does not know it). Orca puts the tab on the paired desktop and carries its loopback
  traffic back to the server. `Artifact open` answers `opened_in: "orca"`; the hub logs `shown in Orca`, the step
  logs what Orca said when it fails. Tested with a fake run (`orca-open.test.ts`), an injected step
  (`orca-open-daemon.test.ts`) and a stand-in script (`packages/daemon/test/orca-open-e2e.test.ts`); not run against a real Remote Orca
  Server here. Finding the command line, the environment without those variables, running it and reading its `--json`
  envelope are `packages/daemon/src/orca-cli.ts` (`orcaProgram`, `orcaEnv`, `orcaRunner`, `envelopeOf`, `saidBy`,
  `unknownFlag`), shared with the waker below.

- **Waking idle agents in Orca** (`packages/daemon/src/orca-wake.ts`, for a Remote Orca Server, where the Orca
  plugin cannot run, and for chats anywhere, which the plugin cannot type into): `open-artifacts hook` adds where in Orca its agent runs to its `hook` body (`orcaPlaceFrom` in
  `orca-cli.ts`): `orca: { pane }` when `ORCA_PANE_KEY` is a pane key (`orcaPaneKey`: `<tab id>:<UUID or number>`, at most
  200 characters), else `orca: { chat }` when `ORCA_AGENT_SESSION_ID` is a chat's id (`orcaChatId`: 8 to 128 letters,
  digits, `_` and `-`). Orca gives a chat's agent no pane, and an agent process that several chats share (Codex's app
  server, Hermes) neither, so those sessions are not known to be in Orca. The daemon's `hook` route keeps the place
  with the session in `sessions.json` (`HarnessHub.remember(ref, { orca })`; a hook without one clears it, and one that
  names a place clears it from any other session that had it, `sameOrcaPlace`, a pane by key or UUID leaf: a pane or
  chat runs one agent at a time).
  `HarnessHub.orcaPlaceOf` answers that place, or for an `orca` session the pane its id is (its MCP server's
  `--session-env ORCA_PANE_KEY`). The `nudge` the daemon gives `WakeRouter` asks `OrcaWaker.claims(target)` first:
  waking is on (`settings.orca.wakeIdleAgents`: `on`, or `auto`, the default, for a chat, for a session the Orca plugin
  attached, and for a terminal when `hasScreen` is false or `OrcaKindProbe.known()` says `server`; the plugin's own switch
  off is off), Orca's command line is found, or the plugin's `cli` is there (`OPEN_ARTIFACTS_ORCA=off` turns both off),
  the session has a place and a folder, and its harness
  is not `claude-code` (its plugin's monitor wakes it; the monitor starts once the session has used the skill, so an
  idle Claude Code session that never did is not woken). Claimed, `OrcaWaker.add` replaces the profile's nudge (Codex's
  `codex queue` too); `NUDGE_REPEAT_MS` in the router still joins wakes on their way.
  The Orca plugin (`plugins/orca/src/worker.mjs`) types nothing: Orca lets a plugin type only into the workspace in front.
  It attaches each session with `orca` (`AttachOrca`: its switch, the agent's terminal, the person's line, its command
  line; feature `session.orca`), attaches again when one of them changes, and answers every wake `failed`, so the daemon's
  turn comes. For such an attach the hub keeps the messages in the inbox and answers the artifacts they are about
  (`waiting`), and `OrcaWaker.attached` wakes for them. `HarnessHub.orcaAppOf` is what the plugin said while it is
  connected; its terminal goes before the hooks' place. `session.status` `idle` brings the next read forward
  (`OrcaWaker.idle`), and `session.wake` (the panel's **Ask the agent**, the plugin's command) sends the line at once to an
  agent that is `done`, whatever the switches say (`OrcaWaker.wakeNow`).
  While sessions wait the waker reads `orca worktree ps --json --agent-wait --limit 10000` once a tick for all of them
  (3 s after a wake or a change, doubling to 30 s while nothing changes; asked again without `--agent-wait` for an Orca
  that does not know it), finds each pane's row (`paneKey`, else the same UUID leaf; `rowOf`) or chat's (`address`, `paneKey` or `orcaSessionId`; `chatRowOf`), forgets a session whose row shows another kind of agent
  (`agentType`, mapped by `rowHarness` to a harness with a profile, not the session's; not for `orca` sessions), and
  types only when the session's
  inbox still holds messages (`Inbox.count`, before the read and again just before the line, since its hook may take them
  while Orca answers; empty: forgotten, or `empty` for `session.wake`), wakes came since the last line, the row is `done` with
  an `address` (a pane's), `hasLivePty` is not false, `agentWait` is null or absent, and it has been done 1.5 s (`stateStartedAt`,
  else when the waker first saw it). It runs `orca terminal send --terminal <address> --text <line> --enter --json`, or
  for a chat `orca agent send --id orca_session_id:<chat> --text <line> --json` (`terminal send` takes only terminals,
  `agent send` only chats; a busy chat would queue the line for a turn of its own, so it waits for `done` too):
  the plugin's line, else `orca.wakeLine` (`wakeLine`: one printable line, at most 200 characters, not starting with `-`) for a
  harness whose profile has a `hookDialect`, else `toolLine` (an `ArtifactComments` call for the artifact, or `wait`).
  An `accepted: false` or error envelope is not typed and is tried again (three times); no envelope at all (a timeout)
  counts as typed. A session that left Orca, or waited 24 hours, is forgotten; `Daemon.close` stops it. Logs: `orca
  wake: typed the wake line for <key>` (`sent` for a chat), and why a session in Orca was not claimed. `DaemonOptions.orcaWake` (Orca,
  screen, clock, timings) and `DaemonOptions.nudge` are for tests: `orca-wake.test.ts` (fake run and clock),
  `orca-wake-daemon.test.ts` (the hook route, the CLI's pane, the wiring, the settings), `orca-kind.test.ts`
  (`orcaKindOf`, the probe, `sameOrcaPane`, `rowHarness`), `orca-server-daemon.test.ts` (an Orca server with a screen:
  pages, `auto` in terminals, a pane taken over, another kind of agent), `orca-chat-daemon.test.ts` (chats: the CLI's chat id, the
  wake, a finished task, pages, the Orca app, a chat taken over) and `packages/daemon/test/orca-wake-e2e.test.ts` (a stand-in script). The person's "assign artifact to a session" (`artifacts.assign`) still runs the profile's nudge.

- **Where a new artifact goes** (`Tools.place` in `packages/daemon/src/tools.ts`, `project.ts`, `settings.ts`,
  `config.ts`): a `publish` that names no `folder` is placed by `artifactsLocation`, `home`
  (`<homeWorkspace>/<project>/<slug>`) or `workspace` (`<workspace>/<artifactsDir>/<slug>`). Highest first: the call's
  `folder`, then its `location`; a confined daemon (always the workspace; `location: "home"` is `not_granted`); the
  person's `projects[<project>]` entry in `settings.json`; the project's own
  `<project>/.agents/open-artifacts/settings.json` (`PROJECT_SETTINGS_FILE`; only `PROJECT_SETTINGS_KEYS`,
  `artifactsLocation` and a relative `artifactsDir` that stays inside, are read, every other key is ignored since a
  repository is untrusted); the person's `artifactsLocation`; the harness profile's `policy.artifacts` (`workspace` in
  every shipped profile but `pi`, `omp`, `opencode` and `hermes`); `home`. `artifactsPlacement` reads the files on each call and reports each value's
  source. `projectOf(workspace)` walks up to the top of the Git checkout (never past it, never to the home folder,
  never taking the person's own settings file for a project's): the nearest settings file's folder is the project,
  else the checkout's top, else the workspace; a linked worktree (`.git` file with a `commondir`) has the main working
  tree's identity, read from the files without running `git`. `homeProjectDir` names the project's folder after it
  and marks it with `.open-artifacts-project.json`; a taken name gets 4, 8 or 16 hex digits of the path's sha256. The
  record keeps `project` (`ArtifactRecord.project`, never in `.artifact.json`), and "this project's artifacts" in
  `list`, `quickstart`'s `existing` and `related` are the records of the caller's project or under its workspace.
  The Library API hands the project on as `ArtifactView.project`. Both lists show and filter by it with the protocol's
  `projectChoices` and `projectName`: the library page (`packages/library-page`: `PageArtifact.project`,
  `Filters.projects`, the filter menu's Project submenu, the search), which the daemon serves at `/` and Desktop and
  the DSH plugin mount, and the older home bundle (`packages/shell/src/home`: a chip on each card, a row of projects
  above the grid, and `forHost` counting an artifact made for the host workspace's project as the workspace's).
  When the location came from the harness default and the daemon makes `<workspace>/<artifactsDir>/` in a Git checkout,
  it writes a `.gitignore` (`*`) there. A `root` outside the caller's workspace adds a note to the create result (the
  agent may send files with `publish`'s `files`). `open-artifacts config [list] | get | set | unset [--project | --local]`
  reads locally (`configList`) and writes through the Library route `config.set` (`configSet`: the person's file, the
  project's file, or the person's `projects` entry), which refuses another origin and requires full access in an agent session (`personOnly`
  `config-set`) and is logged as an `audit:` line. `OPEN_ARTIFACTS_HOME_WORKSPACE` names `homeWorkspace` when the file
  does not (the tests use it: `scripts/test-env.mjs`, `packages/daemon/test/helpers.ts`, `e2e/run.mjs`).
  `doctor-location.ts` reports the location in effect and its source for a harness and a folder, warns when it is
  `home` for an app in its `WRITABLE` table (the apps measured to keep their agent to the working folder) unless the
  app's own settings already allow the folder, and names a project file's ignored keys and `projects` entries whose
  folder is gone; it reads only. User docs: `docs/settings.md`.
- **Workspace confinement** (`OPEN_ARTIFACTS_WORKSPACE_FOLDERS_ONLY=1`, `startDaemon({ workspaceFoldersOnly })`, for an
  app that sandboxes its agents): `WorkspaceDirectory` (`packages/protocol/src/workspace-files.ts`) pins a folder by
  real path, device and inode and resolves a path through the real path of its nearest existing parent (a link leading
  out, or a replaced folder, is `not_granted` 403); `readJson`/`writeJson` go through it, the write by a random
  temporary name made with `wx`. `ArtifactStore.create` records `workspaceDirectory` (the caller workspace's identity)
  and `authorizedRoot(record)` resolves the folder through it; the daemon uses that for type-server calls, the static
  page's `/_root/`, zips and `setCapabilities`, and passes the identity in `OpenRequest.workspaceDirectory`, so the
  type server (`server-sdk` `Mounted.workspace`, `requireAuthorized`) and its stores (docs, sheets, uploads, snapshots,
  the frame db's `imports` for `file_path`) refuse the same. In `tools.ts`: `workspaceDirectory(caller)` (a caller with
  no workspace is refused), `artifactFiles(record, caller)` for publish/read, `resolveFolder` and `adopt` keep folders
  in the workspace, `pathOutside` refuses an action's argument path that leads out of it (a path counts when its top
  folder exists), `dataToFile` writes `out_file` inside it, and `reachable` limits `list` (`scope: "all"` too),
  `similarTo` and `relatedTo` to it. `inFolder` makes an artifact at a workspace's top count as the workspace's (in
  every mode). A refused precondition (`if_match` conflict) carries `executionStatus: "not_executed"`, set by the
  dispatcher only (an action's own is removed). Tested in `packages/daemon/test/workspace-confinement.test.ts`.
- **Names from before 0.23** (when Open Artifacts was "Open Artifact"): the new names are the only ones written; the
  old ones are read where installs, older runtimes or a person's files still use them, and are defined only in
  `packages/harness-kit/src/legacy.ts` (exported as `@openartifactsai/harness-kit/legacy` and from `.`),
  `packages/daemon/src/legacy.ts` and one small module per other package. Every process entry first imports a
  side-effect module that calls `adoptLegacyEnv` (each `OPEN_ARTIFACT_*` variable copied to its `OPEN_ARTIFACTS_*`
  name when that one is unset; an empty value counts as set): `packages/daemon/src/bin/legacy-env.ts`,
  `packages/type-server/src/legacy-env.ts` (the same rule inline, so the self-hosted site, which imports the type
  server, does not depend on the kit), the skill's `open-artifacts.mjs`, the plugins' servers and extensions, the
  examples, and the kit's `createHarness`/`ensureDaemon` for the env they are given; a type server built with the SDK
  reads either name (`envOrLegacy` in `packages/server-sdk/src/legacy-env.ts`, for a daemon of 0.22). Children get
  both spellings (`withLegacyEnv`: the daemon's type servers in `servers.ts`, the kit's daemon start, which also sets
  `OPEN_ARTIFACT_HOME` to the home it found so an older runtime uses the same one). `resolveHomeDetail` finds the home
  (`paths.ts` `homeResolution()` keeps it): a named home that is not one of the two defaults is used as is; else, with
  `~/.agents/open-artifacts` a folder, it is used unless `~/.agents/open-artifact` is a real folder too, then the old
  one is used and nothing moves (`both`); with only the old one, it is renamed to the new path and a link (a junction
  on Windows, built at a temporary path before renaming it into place) is left at the old one (`moved`; if the link
  cannot be made the rename is undone, and a failed rename uses the old one, `move-failed`). A user-created POSIX
  symlink is copied to the new path with exclusive creation, so a concurrent migration cannot replace it with a link
  to itself. With neither home, it uses the new path. It checks the new folder before the old one, treats two
  observations of the same directory as one home, and retries briefly on contention before falling back. The result
  is cached per user home. The daemon logs the
  choice's `note` to `daemon.log`, and the `home` doctor check warns with its `fix` for `both` and `move-failed`.
  Desktop's `profile.ts` resolves it only for an unguarded run (`findHome`), and a guarded one refuses either default.
  Also read: the project file `.agents/open-artifact/settings.json` when the new one is missing
  (`projectSettingsFileIn`; `config set --project` writes whichever exists), the project marker
  `.open-artifact-project.json`, `~/OpenArtifact` as the default `homeWorkspace` when `~/OpenArtifacts` is missing
  (`defaultHomeWorkspace`, also Desktop's `folders.ts`), the machine policy file under `Open Artifact`/`open-artifact`
  (`newOrLegacy`), the host's `~/.open-artifact-host` (`dataDirOf`) and the motion type's old TTS cache. Tested in
  `packages/harness-kit/test/legacy.test.ts`, `packages/daemon/test/legacy-names.test.ts`,
  `packages/type-server/test/legacy-env.test.ts`, `packages/host/test/data-dir.test.ts` and
  `packages/daemon/test/legacy-home.test.ts`. User docs: `docs/settings.md#names-from-before-023`.

- **Types people make**: `open-artifacts types new | check | from | enable | disable | trust | untrust | list` and the
  Library routes `types.new`, `types.check`, `types.from`, `types.enable`, `types.disable`, `types.trust`
  (`packages/daemon/src/type-authoring.ts`). The routes refuse any `Origin` but the daemon's own (`http://<one of its
  hosts>`), even with the token, and a cross-site `Sec-Fetch-Site`; `types.enable`, `types.disable` and `types.trust`
  require full access for an agent session (`X-Open-Artifacts-Agent`). The CLI checks this too (`personOnly`, `type-enable`/`type-disable`/`type-trust`/`type-untrust`). Each change is logged as an
  `audit:` line, reloads the settings and broadcasts `types/changed`. The `types` route's `projects` lists the types of
  known project folders (session workspaces, trusted projects, the home workspace, projects a type was made in) for
  the library page's Settings → Types (`packages/library-page/src/settings/TypesSection.tsx`). `type.icon` is a Library read: `api()` sends every other `type.*` name to the Type API.
  `types.from` takes `{artifact}` (a page artifact) or, with the token only, `{path}` (an absolute path to a page saved
  from claude.ai, `typeFromSaved`: `stripFrameRuntime`, `withInferredCapabilities` from `capabilitiesUsed`,
  `metadata.json` read as untrusted one-line text, `SKILL.md` from the `notes-for-claude` block via `pageNotes`).
- **Templates** (types with `base`, `docs/references/artifact-types.md#templates-types-with-base`): `types new <id>
  --base <type>[,<type>]` (`types.new` with `base`, `newTemplate`), `types from <artifact> --as-template` (`types.from`
  with `asTemplate: true`, `templateFromArtifact`; a doc's starter is exported as Markdown through the docs type) and
  `types from-skill <folder> --base <type>` (`types.from` with `skill`, an absolute path, token only,
  `templateFromSkill`), all in `packages/daemon/src/template-authoring.ts`. `Artifact publish` with a template's
  `type_url` (and `base`) makes an artifact of the base type with `template` in its record and marker
  (`packages/daemon/src/templates.ts`). In the instructions for the agent, `templateSection` explains how to interpret
  “Match my language” using the person's preferences and conversation, including when the prompt contains only a link
  after the generated text. Edits preserve the existing language unless the person requests a change. `templateSection`
  also appends `templateAttributionLine` when `templateAttributionEnabled` (`settings.templateAttribution !== false`) is
  on, instructing the agent to credit Open Artifacts (`OPEN_ARTIFACTS_REPO_URL`) and the template (with its localized
  names from `i18n` and a link: for an official template its page on the official website (`officialTemplatePage`:
  installed from the official marketplace, or linked to its folder there), else its resolved `templateRepoUrl` from
  `homepage`, direct GitHub installs, or GitHub marketplace sources, never leaking local paths) inside the artifact's metadata block or credit line unless the person asks to omit
  or removes it; `templateResult` and `templateReadFields` expose `open_artifacts_repository` and `repository` (when
  resolved) on `template` while attribution is on. `GET types` returns `templateAttribution`, `POST types.attribution`
  (`SETTINGS_ROUTES`, `owner-access.ts`, person-only unless `agentAccess: "full"`) and `open-artifacts config set
  templateAttribution on|off` persist it in `settings.json` and broadcast `types/changed`; the start form's **More
  options** (`StartFields.tsx`, `template-attribution.ts`, `open-artifacts.template-prompt.attribution` in
  `localStorage`) and **Settings → Types** (`TypesSection.tsx`) both read and save it, and `startPromptText` adds an
  explicit omit line when turned off.
  `open-artifacts unrestrict <id>` (`artifacts.unrestrict`, restricted to the owner
  or full access in an agent session, `personOnly` `artifact-unrestrict`) clears `ArtifactRecord.restricted`, logs an `audit:` line, reopens the page and broadcasts
  `artifacts/changed`; frame-host reads the restriction from the Type API (`TypeApiArtifact.restricted`) at each mount.
  A `design` or `design-system` (`SCRIPTED_BASES`) runs its artboards' and previews' scripts in frames of the editor's
  origin, which take the editor's policy, so `type-server` serves every file of such an artifact with
  `restrictedEditorCsp(network)`, read from the same Type API at each mount.
  This computer's copy of an artifact someone else owns has the same limits (`restriction.ts`: `by: 'person'`, no network, a
  page's `COPIED_PAGE_CAPABILITIES`), set by the pull or by the sync that learns of the new owner. `artifacts.unrestrict`
  refuses it while `remote.owner` is there. What an agent reads from it carries `SHARED_CONTENT_NOTICE`.
  The Shell says so above the page (`RestrictedNotice.tsx`, with **Lift restriction…** behind a `ConfirmDialog` for the
  local owner role) and so does the library card's More actions menu (`ArtifactTemplate.tsx` in library-page, which
  also names the template and offers **Save as template…**: `types.from` with `asTemplate`, only for an artifact of a
  built-in type; `types.from` and `artifacts.unrestrict` are in `SETTINGS_ROUTES`, so Desktop and DSH forward them).
- **A type's start form** (`start-form.ts`, `components/StartDialog.tsx` and `library/start.ts` in library-page;
  `start-request.ts` in the daemon; `start-files.ts` in protocol): starting a type with `inputs` or start prompts
  (`needsStartForm`) opens the form through the store's `begin`; its words come from `startFormView` (`i18nFor`,
  `localizedInputs`, `localizedStartPrompts`, each cut to `TEMPLATE_LIMITS`). `startFormLayout` says what is on screen
  at once and what waits under More options, and finds the type's own language field (`languageFieldOf`, by its choices:
  `languages.ts`, which also keeps the person's picks in this browser). `startPromptText` (`start-prompt.ts`) makes the one
  prompt of it all: the options as a list, any other long value after it in tags, and the material (`takesFiles`: `source`
  and `files` inputs) last, in tags named by its input that carry its label; Copy copies that text, and Start calls the
  host's `create(type, into, start, to)` with a `StartRequest` (`base`, `prompt`, `values`, `files`, and that text as
  `request`). `startCommand` (`start-command.ts`) makes the short line for a conversation, naming the
  template as its prompt's address does (`commandName`: `<slug>@<marketplace>`, else its id). `StartFrame.tsx` is the frame
  the installed and the not yet installed template's forms share, `StartFields.tsx` its fields, `StartTarget.tsx` the
  Hand to picker over `start-target.ts` (`startTargets` groups `handOverChoices`; `pickTarget` opens on the kept target,
  never on an open conversation, else the first app that starts by itself, else the first link, else Copy). It shows
  only when the host has `PageHost.targets`, which only the daemon's own page gives: `createStarted` makes the
  artifact and sends its files, then `handStarted` hands it over (`artifacts.assign` or `artifacts.start`), and what
  went wrong is left for the artifact's page to say (`home/start-note.ts`). With `targets.here()` (a frame whose
  `host_hello` has `caps.artifacts` and `caps.message`: the MCP App view, or `embedLibrary` with `onMessage`) there is
  no picker: `open_artifact` carries the take-over prompt, and the frame puts it into the conversation (`ui/message` in
  `mcp-app.ts`). `last-start.ts` keeps, per template and in this browser, the choices and the target of the last start
  (`LAST_STARTS`, 40; never typed text or files) for Used recently. A `source` or `files`
  input's value carries the files' `sources/<name>` paths, named as the daemon names them (`startFileNames`). Each host
  sends `artifacts.create` with `start: {prompt?, values, files?: names, request?}` (`startedCreateBody`), then each file's bytes
  to `artifacts.source?id&name` (`startFileUploads`, `application/octet-stream`): the daemon's page itself
  (`createStarted` in `shell/src/home/library/page.ts`), Desktop's main process (`library:create` with `start`, checked
  by `startArg`, then `saveStartFiles`) and the DSH plugin (its `create` and `source` routes, then a new session with the
  answer's `prompt`). A host that says no failure itself returns a promise from `create`; the page says its failure.
  `startRequestFor` checks the start before anything is made. The request is `request` word for word (at most
  `TEMPLATE_LIMITS.request`), with a `note` apart from it (`WakeSourceRequest.note`: the artifact is made already, and
  the chosen start prompt's words when one was picked) that the message's text and `artifacts.start` add after the person's words and the page does
  not show; without `request` it is `startRequestText` (omitting optional `select` values left on Auto, keeping `default: true` booleans turned off as `no`, the files as `- Files:`) and no note. Multiple start prompts default to **Auto** (`prompt: null`, or an explicit `id: "auto"` prompt, `isAutoPrompt`) and optional `select` inputs without a default start on **Auto** (`""`, or `"auto"`, `isAutoOption`): `startPromptText` and `startCommand` omit Auto choices so the agent decides unless the person selects or enters a constraint. With several bases, leaving **What to make** on Auto—or picking a start prompt that names no base—leaves the base to the agent (`startPromptLeavesBase` in protocol's `template.ts`): the form
  sends no `base` and its prompt says so (`baseLeftToAgent`, `start.baseLeft`), the artifact is made as the first base,
  and the note (`openBaseNote`, with or without `request`) has the agent keep it, also when unsure, or make the other one, copy `sources/`
  and delete this one. `artifacts.create` puts it in the `unowned` inbox (`stageStartRequest`: a wake whose request id starts with
  `START_REQUEST_PREFIX`, `start_`, its text with URLs as written) and answers `prompt: startedTakeOverPrompt` (adopt,
  no title, so the page's copy stays the one `artifacts.ask` knows) and `files`. `artifacts.source` is the person's
  only (`originRefusal`, the agent header), at most `START_FILE_LIMITS` (10 files, 25 MB each), and `saveStartFile`
  writes inside the artifact's folder only. While the request waits, `bootOf` gives `startRequest` and that prompt;
  the Shell shows the request (`StartRequest.tsx`: the empty state, and a card on top of the Ask pane, which opens by
  itself for it, `askOpensByItself`) with Copy. `artifacts.start` puts the waiting request first in the new session's
  text and takes it out of the inbox (the ledger: `taken`, or `drafted` with no session id); an adopt gets it through
  `handOff` as any waiting message.

- **Restarts**: `open-artifacts daemon restart` (requires full access in an agent's session, `personOnly` `daemon-restart`) and the
  kit's `restartDaemon` / `Harness.daemon.restart()` stop a daemon that answers its health check (`replaceDaemon`),
  wait for its process and start another (`ensureDaemon`); `HarnessClient.across` holds the kit's reconnects meanwhile.
  The answer names the daemon's process (`pid`): where it is not the one in `daemon.json`, that file was left behind and
  its process id is another program's, so no daemon runs there and nothing is signalled. A daemon that takes the
  connection and does not answer in time runs (`findDaemon`, `answers: false`): `stopDaemon`, `restartDaemon` and
  `ensureDaemon` fail with `daemon_failed`, `daemon stop` ends with an error, `daemon status` says `answering: false`
  and `doctor` warns; none of them says that no daemon runs, and none signals it.
  `Harness.daemon.stop()` (the kit's `stopDaemon`, also under `restartDaemon`) stops it the same way and then
  `HarnessClient.halt` keeps that harness from starting it again (no reconnect; a call that would connect fails with
  `disconnected`; the state is `stopped`) until `daemon.start()`, `daemon.restart()` or `ready()`; its answer lists the
  other connections (`harnesses` adapters) because their kits, with `autoStart`, start the daemon again.
- **One daemon per home**: apps that shared a daemon each start another once it is gone. `takeLock` (`daemon-lock.ts`)
  makes `daemon.lock` with the process id already in it (a hard link of a file of its own), and a lock left behind is
  renamed away by the one process that still finds it as it was judged, so one of them gets it. A daemon that finds
  the lock is not its own once it listens stops before it writes `daemon.json`. The kit's `ensureDaemon`, whose process
  ended for that, waits while a live process holds a lock less than a minute old, instead of trying the next runtime.
- **Ending with an app**: `ensureDaemon({ endWithApp })` puts the caller's pid in the started daemon's environment
  (`OPEN_ARTIFACTS_APP_PID`; an inherited value is dropped otherwise, and a runtime switch passes it on). The daemon
  looks for that process twice a second (`whenProcessGone`, `packages/server-sdk/src/child.ts`) and closes itself once
  it is gone, since on Windows a stop from outside ends it before it can stop its type servers. For those the daemon
  gives each server its own pid (`OPEN_ARTIFACTS_DAEMON_PID`), and `serve()` and the built-in types' server end by
  themselves once the daemon is gone. The DSH plugin sets `endWithApp` in the desktop app on Windows: the daemon runs on
  DSH's executable, and its updater cannot replace a file in use.
- The Library routes `types.servers` (the running type servers and their state) and `types.restart` (`{id}`: stop one;
  the next page open starts it again) are for the person's app: `types.restart` takes a JSON `POST` from the daemon's
  own origin or the token, refuses another origin and `X-Open-Artifacts-Agent` with 403 `not_granted`, and logs an
  `audit:` line.

- **Type packages** (`packages/protocol/src/type-package.ts` for the rules, `packages/daemon/src/type-packages.ts`,
  `packages/daemon/src/artifact-import.ts`): a package is `<id>-<version>.zip` (`packageFileName`; `.oatype` before
  0.34, still read). `types pack` (in the CLI process: `types check --for-share`, then `zipBytes`) and the home page's
  Export (`types.pack {id, scope?, project?, as?}`: one of the person's own types, user or project scope, refused for a
  built-in or installed one with `unsupported`; `check_failed` 422 with the check in `current` when `--for-share`
  fails; the zip as `application/zip` with `Content-Disposition`, or as JSON `{name, sha256, bytes, files, data}` with
  `as: "json"`, which the page's hosts pass; an `audit:` line). A local install reads a zip leniently
  (`checkTypePackage(…, {lenient: true})`: files at its top read as if in one folder, `ZipRules.flatTop`; Finder's
  `__MACOSX/`, dotfiles, `Thumbs.db` left out, `ZipRules.skip`, named in a warning); a site's upload stays strict. A
  folder installs as the zip `folderPackageBytes` makes of it. `types.preview {url}` with a GitHub source
  (`parseGithubTypeSource`: `owner/repo[/path][#ref]`, `github:…`, a repository's `github.com` page, `/tree/`, or a
  `/blob/…/artifact-type.json`) reads that folder at its newest commit (`githubTypePackage` in `marketplaces.ts`, the
  marketplaces' GitHub reader: dot files left out, links refused), records `github:owner/repo[/path][#ref]` as its
  source and the commit in the preview, and `types update` reads it there again; a repository holding
  `marketplace.json` but no `artifact-type.json` is refused with `is_marketplace` and the source to add.
  `types install | update | uninstall` and `import` go through the daemon's routes `types.preview`,
  `types.install`, `types.update`, `types.uninstall` (with `scope: 'user'`: a type of the user types folder moved to the trash), `artifacts.import`, so each is an `audit:` line). A preview reads
  and checks the whole package (`checkZip`, `packageEntryProblems`, `manifestPackageProblems`, the declaration with
  `readStaticDeclaration`) and stages the bytes by sha256 in `<home>/types-staging`; install takes `{sha256}` and
  unpacks exactly those bytes into a dot folder of `<home>/types/` (`OPEN_ARTIFACTS_INSTALLED_TYPES`), checks the
  unpacked tree again and renames it into place; `<home>/types.json` records `uid`, `source`, `version`, `sha256`.
  The registry's `installed` root sits between `extra` and `builtin`, is never trusted (`TypeInfo.ownCode` with an
  untrusted root is refused in `servers.ts`; `untrustedEntryRefused` in `types.ts` drops an installed manifest's
  `entry` and an untrusted project's `entry.url`) and never takes a built-in id. Unpacked files are written `0644`.
  The routes go through `typesRefusal` (own origin only, no cross-site; install, update and uninstall refused with
  `X-Open-Artifacts-Agent`). Restrictions follow `TypeInfo.trusted`, not scope: frame-host gets
  `OPEN_ARTIFACTS_TYPE_SCOPE` and `OPEN_ARTIFACTS_TYPE_RESTRICTED` (`stampOf` includes `trusted`, so trusting a project
  restarts it); when restricted it sets `installedTypeCsp(network)` on every content-origin response and its session
  answers `sandbox: RESTRICTED_FRAME_SANDBOX`, which the outer page sets on the inner frame, and
  `outsideLinks: false` (`FrameEnv.outsideLinks`: the inner shell's `openFromPage` then opens no link the page hands
  it with `__frame_nav` and shows the "can't be opened here" notice; a site says the same for a published type, not
  for its own page type). The daemon does the same
  for a restricted static type in `staticEntry`, puts `sandbox` in `ShellBoot` for the Shell's `Stage` frame and sends
  `frame-src http://*.frame.localhost:<port>` on that Shell page. `restrictedTypeNotice` gives the type's
  `third_party_notice`; reads of such an artifact add `PAGE_CONTENT_NOTICE` (`pageContentFields` in `tools.ts`).
  Links out of a folder are neither served nor written through (`realInside` in `paths.ts`, `staysInside` in the
  server-sdk's `frame/files.ts`, used by publish, db, assets, comments and `artifact-type/`; the stores take it as
  `LINK_GUARD`, a host without links passes `PLAIN_GUARD`). Artifacts record `typeUid` (and `typeSource`) in the record and `.artifact.json`;
  `typeMismatch` refuses open and writes, and `readArtifactArchive` finds an import's type by that uid. A static type's
  `artifact.archive` is zipped by the daemon (`archiveEntries`); frame-host answers `/__open-artifacts/archive` itself.
  Every preview carries `digest` (sha256 of `digestListing` of its files, `type-changes.ts`), recorded in `types.json`,
  and, when the id is installed already, `changes` (`typeChanges` against the installed folder: capabilities and
  `openArtifacts.network` added/removed, SKILL.md's changed lines by an LCS diff, at most 300, `base` when it moved),
  which `previewText` shows.

- **Anonymous statistics** (`docs/statistics.md` is the public description; `packages/protocol/src/statistics.ts` for the
  shapes, the closed lists of names and the pure arithmetic, `packages/daemon/src/statistics.ts`, `cli-statistics.ts`):
  `Statistics.sending()` is the one gate (`statisticsEnvironment`: `DO_NOT_TRACK`, `OPEN_ARTIFACTS_STATISTICS=off`, `CI`,
  redirected GitHub addresses without `OPEN_ARTIFACTS_STATISTICS_ENDPOINT`; then the setting; then the notice), asked
  before every count, request and read. Counted where each thing happens: `Tools`' `made` (an artifact created, never
  adopted, copied or imported), `WakeRouter`'s `commented` (a thread queued for an agent), `used` (`shellPage`, a tool
  call, `GET statistics?opened=1` from the home page), and `types.install` for an install (`Marketplaces.officialInstall`,
  no type of that uid here before, `counted` in the request or the notice shown). A name outside the lists becomes
  `other` before it is written. Files in `<home>/statistics/`, each changed under `withFileLock` (`file-lock.ts`, shared
  with `agent-plugins/installs.json`): `state.json` (notice, last day counted, who is sending), `days.json` (deleted when
  turned off) and `sent.json` (the last 100 requests); the counts on the cards in
  `<home>/marketplaces/open-artifacts/installs.json`. A day's counts leave `days.json` before they are sent, so two
  daemons of one home never send a day twice. Routes `statistics`, `.notice`, `.set`, `.clear`: this computer's own pages
  and command line only; the notice and the record never from an agent's session. A new name in a list (a type, a
  harness profile: `packages/protocol/test/statistics.test.ts` compares them) is `other` at the service until it knows it
  too. Tests turn them off with `OPEN_ARTIFACTS_STATISTICS=off` in every shared environment; `OPEN_ARTIFACTS_STATISTICS_DELAY_MS`
  shortens the waiting only beside `OPEN_ARTIFACTS_STATISTICS_ENDPOINT`. Sites (`packages/host`, Cloudflare) have none of it.
- **An app that carries Open Artifacts** (`packages/protocol/src/embedding-host.ts` for the shape and the one question
  `hostRefusal`; `embedding-host.ts`, `install-requests.ts` and `person-step.ts` in the daemon; `host.ts` and
  `templates.ts` in the kit; guide: `docs/integrating/host-app.md`). `<home>/host.json` says what the app's product
  offers. `embeddingHost()` reads it once per process (the daemon again at its start) and throws `invalid_host` for one
  that does not read; the shared home never has one. `loadSettings` applies it last (`withHost`): the two folders, the
  app's marketplaces (`hostMarketplaces`), `allowedMarketplaces` when `userAdded` is false. The type registry marks what
  the app does not offer (`TypeInfo.blocked`), and `packageRefusal` in `type-packages.ts` asks the same of every
  package, so no file, address or marketplace passes by. `hostTemplate` is the other half: every list, preview and
  update shows a template with the bases the app offers and without the start prompts of the others (`TypeRegistry.list`,
  `asOffered` in `marketplaces.ts`, `offeredManifest` in `type-packages.ts`), while `declaredBase` keeps what the
  manifest names, for its starter folders. Under `scriptless`, `bringsCode` judges only the starters of the bases the app
  offers (`offeredStarters` for a list and a package, `folderBringsCode` for an installed one).
  `sameSourceOnly` is asked where something would be fetched: `entriesOf` (reading a list), `entryPlace` (pictures and
  packages), `fetchLimited` (redirects), `Statistics.installs`. `DaemonState.host` is the file's sha256: `servesHost` in the
  kit replaces a daemon of another file and does not use one that leaves it out.
  What the agent reads names only the built-in types there are: the skill, the prompt and the tools' texts carry marks
  (`{{#motion}}…{{/}}`, `{{, slides:…|docs:…}}`) that `offeredText` in `packages/protocol/src/offered-text.ts` resolves.
  `builtinsOf` in `harness-skill.ts` says which (offered, on and able to run), the kit reads `host.types.builtins`, and
  the site its own list. A sentence that speaks of one type goes in a mark, or `offered-text.test.ts` fails.
  Preinstall: `Daemon.preinstall` installs each entry once (`<home>/preinstalled.json`), follows a folder
  marketplace's newer files, and tries again every five minutes what could not be read.
  An agent that needs a template: a marketplace with `agentInstall` installs it (`installDirect`, as for the official
  one elsewhere); else (`requestInstall`)
  `InstallRequests` keeps one request per entry in `<home>/install-requests.json`, hands it to the app's adapter
  (`install.request`, `caps.installs`, only the harness `host.json` names), takes `install.answer`, and tells the
  sessions with `WakeRouter.send` (reason `task`). Every sentence that would name our home page or a terminal goes
  through `personStep`, `personDecides`, `placeName` or `oursOnly` in `person-step.ts`: a new one must too.
- **The language of a page** (`viewerLanguage` in `packages/shell/src/lib/language.ts`): what the address says (`lang`),
  then what the app said (kept in the tab's session storage, so a reload keeps it), then the person's setting, then the
  browser. An app says it in `host_hello.language` (feature `embed.language`), read by `languageTagOf`; `host-language.ts`
  loads the page again at its place when `sameLanguage` says the words would change, and waits while something is unsaved
  or the page fills the screen. Only the outermost Shell takes it: one inside another artifact follows its address.
  `boot` carries `lang` when the address or the app said one (`langOf` in `daemon.ts`), for a type whose entry has
  `{lang}`. The address the title menu hands to the browser leaves the app's language out.
- **Marketplaces** (`packages/protocol/src/marketplace.ts` for the shapes, `packages/daemon/src/marketplaces.ts`,
  `marketplace-build.ts`, `cli-marketplace.ts`): `settings.marketplaces` (the official `open-artifacts` by default: `OFFICIAL_MARKETPLACE`, the repository
  openartifactsai/open-artifacts-templates)
  and `allowedMarketplaces` (`marketplaceAllowed`: exact `marketplaceSourceText`, or a GitHub one without `#ref`). A
  `Place` reads a source: `githubPlace` (`GET {api}/repos/<o>/<r>/commits/<ref>` with `Accept:
  application/vnd.github.sha`, files from `{raw}/<o>/<r>/<commit>/<path>`, `git/trees/<commit>?recursive=1` only when
  there is no lock; when the API fails as `unreachable`, its hourly limit's 403 or 429 included, `githubCommit` takes the
  commit from `GET {git}/<o>/<r>.git/info/refs?service=git-upload-pack` (`parseGitRefs`), and says the API's failure when
  that does not settle it; `OPEN_ARTIFACTS_GITHUB_API` / `_RAW` / `_GIT`, the last asked by default only while the other
  two are GitHub's own; the official marketplace's first read, when GitHub fails as `unreachable` or `timeout`, takes the
  website's `/templates/official.json` instead: `OFFICIAL_LIST_PATH`, `OfficialList`, `officialCopy`, at
  `officialSiteUrl()`, never with `sameSourceOnly`), `urlPlace` (no listing) and `directoryPlace` (realpath
  inside, no links). `fetchLimited` is https (or loopback http), `credentials: 'omit'`, manual same-scheme redirects,
  `MARKETPLACE_LIMITS` sizes and `MARKETPLACE_FETCH_MS`. `fetchMarketplace` reads `marketplace.json` (else
  `.open-artifacts/marketplace.json`) and the lock beside it; entries come from the lock, else each manifest is read;
  text is `plain()`. The official source's list (`isOfficialSource`, whatever its name here) is read at the commit its
  `marketplace.signed.json` names once `officialKeys()` has a key: `checkSignedList` (the signature, over
  `SIGNED_LIST_CONTEXT` and the payload's text), the digests of index and lock, `olderThanSeen`, entries with files
  elsewhere left out; the website's copy has to carry the same file (`signed`). A failure has the code `signature` and
  keeps the last read. `keepSignedList` writes `<home>/official-templates.json` (`key`, `sequence`, `signedAt`, `withdrawn`, and
  `found`: the withdrawn versions that were here), never over a newer one; what a key signed that counts no more is left
  aside, and `cachedRead` takes the list on disk only while that file knows it. `withdrawnTypes()` matches it against `types.json` by `uid` and digest:
  such a type is `blocked` in the registry (before any reason of the host's), `readTypePackage` answers 403 for the digest, `TemplateUpdates.replaceWithdrawn`
  puts the safe version in, `Daemon.withdrawnListed` tells open pages, and `Tools` puts `withdrawnTemplateLine` or
  `madeWithWithdrawnLine` into what an agent reads of an artifact made with one. The page's notices come from the routes
  `marketplaces.withdrawn` and `marketplaces.withdrawn.dismiss` (`withdrawnNotices`, `gallery/Withdrawn.tsx`). The daemon
  reads the list again every `OFFICIAL_CHECK_MS`. See [official-templates.md](official-templates.md).
  What was read goes to `<home>/marketplaces/<name>/read.json` (+ `state.json`, `images/`); the
  routes `marketplaces`, `.entries`, `.search`, `.image` read it (`originRefusal`; agents may), `.add`, `.remove`,
  `.update` are refused with `X-Open-Artifacts-Agent` (`PersonAct` `marketplace-*` in the CLI) and log `audit:`
  lines. `marketplaces.add {source, as?, preview: true}` (`Marketplaces.preview`) runs the add's checks (`toAdd`:
  the source's form, `allowedMarketplaces`), `fetchMarketplace` and `entriesOf`, and answers `MarketplaceAddPreview`
  (`name`; `marketplace`, a `MarketplaceView` of this read; `entries` as `GalleryEntry` with `preview: []`, `icon:
  null`; `added`, the name a source of the same `marketplaceSourceText` has; `nameTaken {by, suggestion}`, from
  `nameHolder` (another source's name, or the official name for any other source) and `freeName` (the protocol's
  `freeMarketplaceName`, which the page uses too: `<name>-<owner>` for GitHub, else `<name>-2`…); `notes`) without writing settings, `read.json`, `state.json` or pictures, and without an
  `audit:` line; it is refused with `X-Open-Artifacts-Agent` like an add. A `not_found` from reading a source carries
  `reason` (`MarketplaceErrorReason`, set by `missing()`): `no_index` (no `marketplace.json` at the folder, repository
  path or address; GitHub's 409 for an empty repository) or `no_source` (GitHub's 404 for the repository, 422 for its
  ref; a folder that is not there). `marketplacesCall` adds it to the error body (`marketplaceReason`); the page's
  `RouteError.reason` keeps it (`libraryCall`, DSH's `DaemonError` and settings route; Desktop's bridge must pass it
  on too) and `gallery/logic.ts`'s `addFailureOf` turns code and reason into the add dialog's case. The other cases
  are the codes: `unreachable`, `timeout`, `invalid`, `not_granted`, `invalid_argument`. `GalleryEntry.files`
  (`entryFiles`) is `{count, bytes}` from the lock's `files`, else from `CachedEntry.listed`, what a read without a
  lock saw (plain files of GitHub's `git/trees`, of `directoryPlace`, or of a package entry), else null (a lock entry
  without `files`, `urlPlace`, a `read.json` from before `listed`). `GalleryEntry.standing` is `siteTypeStanding`
  with the digest in place of the sha256. `types.preview {entry:
  "<slug>@<market>"}` goes through `Marketplaces.entryPackage` (`packEntry`: the lock's files, each size + sha256
  checked, then the digest, zipped under the slug with fixed modes and dates; a `package` entry fetched and its sha256
  checked; any mismatch is a `checksum_mismatch`), `readTypePackage`, a uid check, then `stagePackage(..., {
  marketplace })`, so `types.install` records `marketplace {name, slug, at}` and `source` `<market>:<slug>@<at>`; the
  preview's `marketplace.verified` is true when those checks had something to check (a lock's digest or files, a
  package's sha256) and false for a folder read without a lock. `types.update` of such a type re-reads that
  marketplace first. `marketplaces.image` serves only an entry's declared previews and icon (type by extension and
  magic bytes, sha256 against the lock, `nosniff`, a sandbox CSP; `as=json` a data URL). `types.install` and CLI
  `types install <slug>@open-artifacts` allow installing verified official marketplace entries from an agent session
  even in `protected` mode when `officialMarketplaceAllowed` holds, while third-party installs, updates, uninstalls and
  `marketplace add | update | remove` still require full access. When no installed type matches an open-ended
  `quickstart` intent (including ties), `ToolsOptions.officialQuickstart` (`Marketplaces.officialQuickstart`) ensures
  the official marketplace is read (`ensureOfficial`, with 1 h stale (`MARKET_STALE_MS`) / 5 min miss / 60 s error cooldowns; third-party
  marketplaces are never fetched), surfacing uninstalled official lines in `official_templates` and high-precision
  official matches alongside exact cached matches in `available` (three slots: exact entry keys and slugs before titles
  and intents, original spelling then official marketplace on ties). `marketplace
  build` runs in the CLI process (`checkType --for-share` per folder entry, deterministic JSON, `--check` exits 1).
  The library page's Templates view (`packages/library-page/src/gallery/`, the `gallery` prop of `ArtifactsPage`: the
  daemon's page, Desktop and DSH, not a site's home page) reads `marketplaces`, then `marketplaces.entries` once per
  marketplace on its own (a failure marks that marketplace in the source menu and stays where its cards would be, with
  Retry; one still reading after 8 s says it is slow, until the daemon's own time limit answers), and `types.sites` for
  the connected sites in that menu (`sourceChips`: each source's count for the search, every category);
  a card's `pages` (the manifest's `gallery.pages`, else its previews; each a `marketplaces.image` route) load once
  the pointer stays on it (`useLoadedPictures`) and turn with it (`pageUnder`), and Quick look (`gallery/QuickLook.tsx`)
  shows them large and goes through the cards listed;
  `gallery/logic.ts` caps and flattens every publisher string (no HTML)
  and picks the page language's words with `i18nFor`. `galleryEntryOf` keeps an entry's `inputs` and `templates` as
  the protocol reads a manifest's (`inputsOf`, `startPromptsOf`, `TEMPLATE_LIMITS`), their `i18n` words
  (`templateI18nOf`) and `files` (`filesOf`: a count of at least one, never 0); a `GalleryCard` carries `inputs`,
  `templates` and `files` (a local type's own inputs, none for a site's type); `entryTile` makes an entry the tile
  `startFormView` reads, for the form before an install. `addPreviewOf` reads the add preview (its entries only of
  the name it gives, without pictures); `gallery/AddMarketplace.tsx` (parts in `gallery/add-market.ts`) shows it, or
  the failure, for the address read, checks the name as it is typed (`nameProblemOf`) and then adds `{source, as}`
  (a `conflict` shown as a taken name); the official marketplace's row has no Remove. Details
  (`gallery/GalleryDetail.tsx`) read `types.preview {entry|url}` when they open (under the installed id for an update,
  so the preview carries `changes`), for the SKILL.md, the prompt line and the package's own capabilities and sites.
  Their buttons sit beside the card's name (sticky as the details scroll; on a narrow page in the panel's footer):
  Use this template (the card's Use, below), Install, Update and Uninstall. Install and Update install at a click the
  package the details were read from, staged by that `types.preview` (`types.install {sha256}`, under `as` for a
  clash; an update of a type installed from the same source, `types.update {id, sha256}`), and Uninstall calls
  `types.uninstall {id}` at a click (`removalOf`: an installed type, or a marketplace card that is `published-here` of
  the `user` scope, whose Uninstall calls `types.uninstall {id, scope: 'user'}` and `removeOwnType`: the folder of the
  person's own types folder goes to `<home>/trash/types/`, a link is only unlinked, and nothing outside that root is
  touched; one no source lists, and that one, are asked about first).
  The details of an update show what it changes from the installed copy (`Changes` of `settings/TypeDialogs.tsx`).
  The button says it is at work, and a failure is written under the name with Retry, which reads the package again.
  Pictures come from
  `marketplaces.image`: an `<img>` address when the host gives `SettingsApi.imageUrl` (the daemon's same-origin page),
  else its `as=json` data URL. The store's `gallery` (`openGallery`/`closeGallery`) is the view's state; the daemon's
  page keeps it in `#templates[/<card>]` (`#gallery` read as an old form), and Desktop's
  `open-artifacts://install?entry=<slug>@<market>` opens a card's details, where Install waits for the person's click
  (`galleryInstall` records that a link asked). With
  Templates (`gallery`), the New menu (`CreateMenu`) lists the built-in types, and the installed templates (`ownTiles`) in
  a list beside it; over the artifacts, the home page's line of templates (`gallery/HomeTemplates.tsx`) lists the installed templates by the last `PageArtifact.template` use, then the official
  marketplace's `marketplaces.entries` not installed (`templateShelf` in `gallery/logic.ts`; an installed one that is an
  official entry is one card, keyed by its card, else `local:<id>`, which `cardAt` resolves). `useOfficialTemplates`
  shows the entries as last read, then asks with `refresh=1` when `marketStale` (`MARKET_STALE_MS`), also on
  `visibilitychange`. A card's version is `cardVersion`: the folder's own when the type is here (`siteTypeStanding`'s
  `local.version`), with the listed one as `newer`. In a start form `newer` is a link (`updateLink`): `here` runs
  `types.preview` and `types.update`, then the store's `templateUpdated` opens the new version's form with what was
  filled in (`carryStartForm`); `details`, or a preview that is not a `plainUpdate` (it asks for more, or
  `changes.edited`: the installed files' digest is not the one recorded), opens the details. The line
  scrolls sideways, with ‹ › when more than fit; narrow, it is the first four as rows. With no template at all it is left
  out. A template is one button that starts it, on the line and in Templates (`TemplateCard.tsx`,
  `RecentTemplates.tsx`); where a click cannot start it (`cardStarts` in `gallery/logic.ts`: nothing to ask, the id is
  another type's, a host that makes nothing) it opens the details. The library's search, filter and layout sit on the Your artifacts heading under the line on the
  home page (`homeSection`), in the page heading elsewhere; a menu that grows past the window moves up (`Menu`). Starting from a card
  (`startTemplate`, `templateFlow`) starts an installed one (`begin`), installs an official one and starts it in one
  dialog (`types.preview {entry}`, `types.install {sha256}`, then `startInstalled`), or shows a third party's
  confirmation read from `types.preview` first (`gallery/TemplateUse.tsx`, whose Install only and Install and use act
  at that click). The details' Use this template does the same, except for a third party's: there what it brings is on
  screen already, so it installs at the click, as Install does, then `startInstalled`. `startInstalled` carries what
  was filled in before the install to the installed type's form (`carryStartForm`) and makes the artifact at once
  only when both forms ask the same (`sameStartForm`, which compares the base each start prompt picks too).

- **Page artifacts**: `Artifact publish` takes `capabilities` for a `page` artifact only (omitted keeps, `{}` clears,
  an object is the whole set), kept in the record (`ArtifactRecord.capabilities`) and `.artifact.json`; frame-host in
  page mode grants exactly those (plus `artifact` and `permissions`), and serves the page's own `index.html` and
  `artifact-type/` (a page flattened from a type carries that type's there). The frame runtime defines `window.claude` as a
  read-only alias of `window.openArtifacts` unless the page already has one. `LinkHub` publishes a page only to a site
  whose `hello` says `features.pages` (`PAGE_NO_SITE` otherwise; custom static and page-style types stay
  `CUSTOM_NO_SITE`; a custom frame type, `isSiteKindType`, goes to a site whose catalog has it: see Site types). The declaration does not travel with files (`.artifact.json` is not `linkSynced`): after a
  publish the daemon sends a changed one by `link.capabilities`, and takes the owner's change on the site from the
  `artifact` event's `capabilities`; `ArtifactRemote.capabilities` is the last agreed one, so neither side echoes.
  What a page says of itself in its head is read by the daemon (`PageMetaCache`, `daemon/src/page-meta.ts`, again only
  when `index.html` changes): its `<meta name="description">` becomes `ArtifactView.description`, matched by the
  library's search and `Artifact list`'s `query` (`ToolsOptions.descriptionOf`), and a `<link rel="artifact-thumbnail">`
  (PNG or JPEG inside the folder, at most 1 MiB, one more for `prefers-color-scheme: dark`) is served by
  `artifacts.thumbnail` (`scheme=dark` for the other) under the content stamp, so hosts take no picture of it; a picked
  thumbnail still wins. A site shows the same pictures, and only those (`host/src/core/thumbnails.ts`; which file a link
  may name is one rule, `pageThumbnailFile` of the protocol): the catalog keeps the version of what a page names
  (`artifacts.thumbnail`) with the change number it had when its files were looked at (`thumbnail_change`). The list
  answers from that and then has the pages looked at that changed since, at most 48 a list, so no writer of a page has
  to say anything and pages from before get theirs. `thumbnails-changed` makes open libraries read the list again; it is
  no change of the artifact, so no computer syncs for it. The files are read by `host/src/node/page-pictures.ts`, on the
  Worker in the page's own object (the room call `picture`). Across a reload for a change of files, `window.openArtifacts.hot` hands the page's own state
  over: the inner shell (`frame/client/shell.ts`) sends `__frame_hot_capture`, the runtime runs the page's `snapshot`
  and keeps its JSON in the tab's session storage for the next view (`hot.data`, `hot.from`), and a page that
  registered `accept` is offered the change first (`__frame_hot_update`, answered `applied`, `deferred` or a reload).
  Each version loads in a frame of its own behind the last one (`leaving` in `shell.ts`), which goes once the new page says
  `__frame_drawn` (`page/drawn.ts`), at the latest `LAST_SHOWN_MS` after the new page connected; then the new page hears
  `__frame_in_front`. Until that, or until the person acts in it, it leaves what the last page kept in session storage
  there (`open-artifacts:reload`, `…:reload-input`), so a version that is itself replaced early loses nothing, and it
  follows the last page's scrolling and input through the `storage` event. The reading place is kept as the words at
  the top of the window (`page/reading-place.ts`). A page answers `__frame_hot_held` to a capture that comes while an input
  method composes, and the shell waits up to `COMPOSING_MS`.
  A page's `#name` (`PAGE_FRAGMENT`) goes up as `page_anchor` to the Shell's address and the host's `place`, and
  comes back down as the `goto_anchor` chrome command. A custom type with a page of its own has the same places: its
  boot says `pagePlaces` (the daemon for a `frame` type that is not a page type, a host for a published type), and the
  Shell reads the type through `placeType`. Motion uses `FILM_PLACE_FRAGMENT` for page and version
  links, watch mode and moment links. The Shell delivers a fragment such as `#page-dawn-t2` or
  `#version-short-watch-t4.5` via `goto_moment`. The film chooses the cut before seeking and reports its
  lasting version and watch mode with `film_place`. The Shell updates its own URL and the host's `place`.
  An empty fragment clears the host's saved place. `copy_moment_link` carries a requested fragment intact.
  A place asked for while the page loads is sent once more when the page can follow it (`early-goto.ts` in the Shell):
  for `slides`, `docs`, `sheets`, `design` and `motion` when it first says its place, for the others at its first ready
  report. A dashboard keeps it until it is drawn (`keepEarlyAnchor`), a free page's inner shell until the page in it
  first says its anchor, and `harness-kit`'s `goto` until `shell_ready`.
  A design canvas keeps its own address on what is shown (`services/page-link.ts` in the editor): `#page=<id>`, or
  `#play-<name>` while one artboard is shown on its own (the focused view, or Prototype view's screen), replaced at
  each step; a page switch pushes a history entry. It reports both to the Shell as `design_page` (`page`, and `hash`
  while an artboard is shown on its own), which the Shell writes to its own address (`designShownFragment`).
  The Shell tells a host that place (`placeOf`) and turns a host's `goto`, or a change to its own address, into
  `goto_design`, which the editor opens (`gotoAddress`) before writing its address again. Framed at an artboard
  (`DESIGN_PART_FRAGMENT`), the Shell hides its bar and adds `design_view=part`: the editor shows that artboard alone
  (`components/PartView.tsx`, `services/part-view.ts`), read-only, and reports it as `design_page`'s `hash`. A preview
  (`DESIGN_PREVIEW_FRAGMENT`, `#preview-<name>`) asks for the same view at any level (`inlineView`, `pageAddress`,
  `barHeight`), and the part view keeps reporting `#preview-<name>` wherever its links go. On a site, a preview that no
  page frames can be kept on a phone's home screen (`home-screen.ts`, with the pre-boot script): tags and a `data:`
  manifest whose start is the narrowest invitation the viewer is given, or the artifact's own address where there is
  none. The name form of an invitation says the same (`HOME_SCREEN_SCRIPT` in the host's `core/app/share.ts`), and both
  pages' policies allow a `data:` manifest (`manifest-src`; the Shell's also allows `'self'`, for the app's own). Safari keeps the first manifest a page has, so it is added once, when the
  invitation is known. Every card
  of the Share panel gives a viewer's QR code and **Copy preview link** the preview of the screen shown on its own
  (`previewPlace` in `place.ts`); otherwise the QR code opens what Copy link copies, with the place in view where the
  card's links carry it (`LinkCopy`'s `places`: this network's card and a site's own panel). A site's links (`site`)
  have a QR code wherever a phone can open their address (`phoneCanOpen` in `share-link.ts`), the network's once it is
  open.
- **The scripts of a page** (`server-sdk/src/frame/client/`): `runtime.ts` (the capabilities) and `page.ts` (what the person
  feels while using the page) are in every page; `page.ts` loads `print.ts`, `markdown.ts`, `review.ts` and `translate.ts` when the shell first
  asks for them (`page/modules.ts`). What the page's behaviors share is `page/frame.ts`; a large behavior has a file of its own
  beside it. Placing comments without `customAnchors` is under `runtime/`: `pointer.ts` and `keys.ts` hear the person, `areas.ts`
  and `quotes.ts` tell what was marked, `words.ts` and `screens.ts` find it again in a page that changed, `deck.ts` turns the
  page's own slideshow, and `boxes.ts` measures. The anchor is `PageElementAnchor` (`frame/page-comments.ts`): a path and a point,
  and optionally the marks of its words, area, quote or screen, so an older anchor stays valid. A page that declares no exports is
  saved as Markdown by asking it (`__frame_markdown_ask`); its text comes back without the values of private fields. `scripts/build.mjs` bundles each script with esbuild; run from source, `clientScriptFromSource` (`frame/local.ts`)
  strips the types and joins a script with the files it imports. So client files import by name only (`import { a } from`) and
  export functions, constants and classes where they declare them (`frame-client-plain-scripts.test.ts`).
  `page/lost-files.ts` loads the page's own pictures and style sheets again that a lost connection cut off, once a `HEAD` of
  the page's address is answered; the runtime does the same for `page.ts` itself. `page/follow-changes.ts` brings the largest
  change into view after a request from the Ask pane: `chrome_hello.asked` is the newest one without an answer, and the
  inner shell passes it on (`__frame_asked`). `page/into-view.ts` scrolls to a part clear of the headers that stay put.
- **Going to a place in a page** (`frame/client/page/arrival.ts`): `page/reveal.ts` opens what hides an element by the page's
  own controls (`sized` first: in a frame without a size all of the page reads as hidden; then `reveal` and `whenShown`); it
  is for whatever brings the reader somewhere, and presses nothing in comment mode (`setCommenting`). A fragment's element goes
  to the top (`bringToTop`), as the browser has it. `page/parts.ts` finds a part by the words of a `goto` that is no id and
  shows it with `page/into-view.ts`. A page
  that draws something within 100 ms of its new fragment is taken for a router and its parts are not searched.
  `page/links.ts` holds what links, forms and `window.open` do: a page the artifact does not have is asked for with a
  `HEAD` first (at most 1.5 s), after the page's own router.
- **An artifact its app put away** (`host_hello.shown`, feature `embed.shown`): the Shell passes it on in `chrome_hello`,
  the inner shell in `__frame_host_visible` (`shown`, beside `visible`, which a background browser tab clears too) and
  in the page's init. `page/playback.ts` pauses and resumes; it replaces `play`, `pause`, `resume`, `suspend`, `connect` and
  `wakeLock.request` before the page's first script, in this window and the artifact's frames in it. `page/queued-sounds.ts`
  drops the Web Audio beats that piled up.
- **Keyboard and focus between a page and the Shell**: `page.ts` installs, from `client/page/`: `focus-back.ts` (what had the
  focus when the window lost it), `escape.ts` (`__frame_escape`, an Escape the page made nothing of), `tab-way-out.ts` (Escape
  twice, then Tab, as `__frame_embed_escape`), `type-on.ts` (a key pressed before a reload gave the focus back),
  `safari-focus.ts`, `scroller-stops.ts` and `decimal-point.ts`. Focus that stops at the inner shell's own document goes on
  to the page (`keyboardToPage` in `shell.ts`), which then hears `__frame_return_focus`; the outer Shell passes on what a
  host gives it (`passFocus` in `shell/bridge.ts`). `__frame_host_keys` tells the page which shortcuts the shell takes: Alt+C
  before the page sees it, Cmd+P (Ctrl+P) only if the page lets it be; the outer Shell's own is `shell/print-key.ts`. The
  runtime starts before `page.js` and what the shell sends on `__frame_connect` can come too early for it: what `page.ts`
  needs then is in the init message, and the rest is sent once the page shows.
- **An offer to comment on selected text**: once a page artifact that takes comments shows, the inner shell sends
  `__frame_selected_ask`, and the page answers with where the person's selection is (`__frame_selected`,
  `client/page/selected-text.ts`). The shell draws the button (`comments-ui/selection-offer.tsx`); pressing it turns
  comment mode on and sends `op: 'words'`, for which the runtime opens a new comment on the selection.
- **Printing a page**: Export > PDF and ⌘P go the same way. The inner shell (`client/shell/print.ts`, `FramePrint`) sends the
  page `__frame_chrome_cmd {cmd: 'export', format: 'print', request, plain?}`; `print.ts` lays the page out (`print/`, one file per
  concern, led by `PaperLayout`) and answers `__frame_print_ready {request, h, page, bleed?}`, from which `sheetRules` makes the
  `@page` and frame rules. A `plain` print, the Shell's own, first hears `{narrow: true, landscape?}` and makes the frame as wide as
  letter paper (816 or 1056 px); it waits 3 s, then prints the page as it stands. A page that lists `print` among its own `exports`
  is printed as wide as it is, and has a minute. `__frame_print_done {printed}` puts the page back. Everything changed on the page
  goes through `Changes` (`print/undo.ts`), which takes it back in reverse. The export permission is asked again before the dialog
  opens. When no `beforeprint` came and `print()` returned at once, the print ends as `blocked` (`ChromeExportState`), and the
  key is the browser's from then on.
  ⌘P: the inner shell takes the key from the page while it can print (`__frame_host_keys`, `takesPrintKey`); for one pressed in
  the Shell around it, `chrome_report` says `prints` and the Shell sends `chrome_cmd {cmd: 'print'}`, or it starts the `print`
  export of an editor that has one (`printPage` in `shell/bridge.ts`). A print the browser starts itself (its menu, a page's own `print()`)
  gets no such layout: `page/print-pass.ts`, in every page, keeps window heights, drawings and scroll places through it, and the
  print rules of both shells (`shell.css`, `shell/src/styles.css`) show the page's frame alone, as tall as the page says it is
  (`__frame_page_height`, passed up as `page_height`). Tests: `frame-print.test.ts`, `e2e/page-print.test.mjs`.
- **A doc written in from a page**: the docs editor in an embed keeps the embed's input from the start
  (`keepEmbedInput` in `main.tsx`) and reads it in `app/host.ts`: `tab` (the tab to show; another id changes tab in
  place, `start.ts`, and the doc's own tab list is left out, `PageCards.tsx`) and `tools: 'writing'` (the foot
  toolbar, the mode and the save state stay in sight with the bar's room, `FootBar.tsx`, `TabsFrame.tsx`; the caret
  keeps clear of the toolbar, `editor/caret-room.ts`; each tab's place is kept for the visit, `tab-scroll.ts`).
  `ask`, the page's mark for one asking, is said back as `asked`, and a new mark opens the named tab again
  (`hearHost`); a tab asked for that the doc does not have is told as `missing` (`missingTab`); `askAgent: false`
  takes the doc's own Ask Agent away (`offersAsk`'s `withheld`). `heading` (an id or a place, `askedHeading`; never
  words, since a site lets a page show a doc its author cannot read) is gone to once the tab's text shows (`app/host-go.ts`: the fold opened, the cursor set without the keyboard, the
  pane scrolled), and not at the tab's kept place; one the tab lacks is told as `missingHeading`. `headings: true`
  adds `headings` (ids, levels and lengths, without the headings' words) and `heading` (the cursor's) to what is
  told, which otherwise keeps its fields and its timing.
  `app/host-tell.ts` emits `{doc: {tab, words, documentWords, rev, saved, state}}` through `shell.embedEmit`, at most
  every 200 ms. The lengths are `docs-core`'s `countWords` (`word-count.ts`: text with Han or kana by the character,
  punctuation included, the rest by `Intl.Segmenter`'s words; `countLength` gives with it how many of the words are
  punctuation marks, told beside every count as `punctuation`), the same function the More menu's third line, the docs
  type server (`type-server/src/docs/word-count.ts`, `read project` with `{kind: 'count'}`) and the agent's `read`
  use; the page adds the server's count of the other tabs to its own of the tabs it holds (`app/doc-words.ts`).
  A tab by its headings is `docs-core`'s `tabHeadings` (top-level headings with words, each with the length to the
  next) and the page's `headingsIn` with `countHeadings` (`topbar/word-count.ts`), held to the same list by a test.
  The server gives it only to a `count` read that asks (`headings: true`), which the daemon's `artifact.outline`
  does (`artifact-outline.ts`, each part's `headings`, 10,000 at most in one outline); the doc's own page does not.
  Tests: `docs-core/test/word-count.test.ts`, `docs-editor/test/host.test.ts` and `caret-room.test.ts`,
  `type-server/test/docs-word-count.test.ts`, `e2e/type-embed.test.mjs`.
- **Artifacts read without showing them** (`use('artifacts')`): a declared capability (`FRAME_BACKED_CAPABILITIES`,
  the owner's only, never in a copied page or a restricted type's page), granted where `FrameEnv.artifacts` is
  present, which is this computer. `artifacts.info` goes to the daemon's Type API `artifact.outline`
  (`packages/daemon/src/artifact-outline.ts`), which finds the artifact as `artifact.info` does and, for a doc, asks
  its type server for the count (`ArtifactOutline`: `id`, `type`, `title`, `version`, `updated`, `words`, `parts`);
  `artifacts.watch` is the runtime asking again every few seconds while the page is in sight; a look that fails is
  told to the watch's `onError`, once per kind of failure. `artifacts.open` is answered by the inner shell
  (`openArtifact` in `client/shell.ts`): it reads the link with `artifacts.info` and follows the Shell's address of
  the artifact in a new tab, only with a click behind the call. Tests:
  `server-sdk/test/frame-artifacts.test.ts`, `daemon/test/artifact-outline.test.ts`, `e2e/type-embed.test.mjs`.
- **Embeds in a page** (`use('embed')`, on this computer and on a site; granted to every page artifact undeclared, and to
  the page of a type people make when the type's declaration names `embed`, `FrameCore.applyDeclaration`): the runtime (`frame/client/runtime.ts`) asks `embed.resolve`
  through the inner shell, which answers `snapshot`, `nested` (its own address has `open_artifacts_embed=1`) and
  `unsupported` (no outer Shell it speaks to) itself and hands the rest to the frame core: `FrameEnv.embeds` (on this
  computer from the daemon's Type API `artifactInfo`, which now gives the target's `id`) turns the link into `{id, type, title,
  part}`, refusing an unknown artifact (`not_found`) and the page itself (`self`). The inner shell builds the outer
  Shell's `/a/<id>?toolbar=0&ask=0&open_artifacts_embed=1` (plus `open_artifacts_card=read` for `editable: false`)
  and the runtime frames it in a closed shadow root of the element, with a footer. The framed Shell
  (`SHELL_PARAMS.embed`) takes `embed_input` from its parent window only and passes the page's `embed_size` and
  `embed_emit` back to that origin (`docs/spec/embed.md`), as well as the editor's `embed_part` when the part the
  address names is not there (`editor-kit/src/part-report.ts`; the page hides the frame under a line and Open, and a
  canvas's live card does the same). It hands its page no board port. New whiteboard cards can use an `embed_size`
  report to adjust their height and a local page's optional `tall` hint to fit narrow content.
  The runtime keeps at most 12 embeds that left the view (`embedsAway`); the others wait (`over_cap`) and start again near
  the view. A link may name a page of the artifact's folder (`?path=`) and a route (`#/…`): `embed.resolve` checks the
  path (`pagePathOf`), and the route goes in through the address the Shell opens at, as any place does. A page that is
  shown inside another (the inner shell says so in the frame's name, `within`) shows only the part its fragment names (`client/page/shown-part.ts`),
  scrolls alone unless the person's own act leads somewhere (`stays-inside.ts` keeps focus and scrolling in,
  `page-around.ts` takes the page around along), and has `data-embedded` on its root (`shown-inside.ts`). With
  `{server, tool, input}` the embed shows a connector's app instead (`client/mcp-app.ts`): the page's `mcp` module calls the
  tool and reads its `ui://` page, which runs from `srcdoc` in a frame without an origin and speaks MCP Apps' JSON-RPC
  with the runtime.
- **Input a live card leaves to its board**: a card's Shell passes up what its page made nothing of. `embed_escape` goes
  up in any case, also for a Tab after two Escapes in a page that keeps Tab (`client/page/tab-way-out.ts`); keys that turn or scroll, wheel turns, pinches and drags only when the board takes them (`card_takes`;
  `protocol/src/card-input.ts`, `shell/src/shell/card-input.ts`). What a page made nothing of is judged by
  `runtime/src/unused-keys.ts` and `unused-gestures.ts`, over `scroll-room.ts`, in the editors and (from
  `frame/client/page/card-input.ts`) in a page. In the editors `useCardInput` (`editor-kit/src/use-card-input.tsx`) hears
  them: a show turns its slides, a board pans and zooms, the card is dragged, and Escape gives the keyboard back.
- **Embeds view-only, and on a site**: a page artifact's inner shell under `open_artifacts_card=read` adds `card=read` to every `/api/frame/*` request, and `viewerOf` serves it as
  a `view` viewer that cannot comment, so view-only holds on the server (also for a page in a board's or design's card).
  On a site the page cannot frame the app origin (the page's frame is on a content domain, and the session cookie is
  SameSite=Lax), so the outer Shell draws the embedded Shell as an overlay. `FrameEnv.embeds.resolve(link, req)` on the
  Node host (`node/frames.ts`, the access cache with the placed viewer's ref) and on Cloudflare (`RoomPages` over D1)
  turns the site's `/a/<id>` or a bare id into the catalog row the viewer may open (else `not_found`;
  `core/page-embeds.ts`). The inner shell keeps it under a random key (at most 12) and answers the page
  `{overlay: key}` only; the runtime then reports the element's box, the part that shows and comment mode
  (`__frame_embed_show/place/drop`), which the inner shell moves into its viewport and sends up as `embed_frame`,
  `embed_place` and `embed_drop`. The Shell (`shell/embed-overlay.ts`) builds `/a/<id>?toolbar=0&ask=0&open_artifacts_embed=1`
  itself, draws it in a layer over its content frame with a footer, lets it take the pointer only at 160 × 120 px or
  more after 500 ms in place, and sends the embedded Shell's hello, size, emit and missing part, and wheel scrolls
  over it, back as `embed_event`. An overlay the person had the focus in is taken away 5 seconds later, out of sight
  (`embed-overlay-view.ts`). The embedded Shell opens its channel only to a parent on its own origin. `/a/<id>` with
  `open_artifacts_embed=1` answers with `frame-ancestors 'self'` (plus the portals), every other answer stays `'none'`,
  and a Shell of an artifact allows `frame-src 'self'`.

- **A Node site with no disk to keep** (`packages/host/src/node/`): what makes a host replaceable on a container platform.
  - *The catalog on Postgres* (`postgres.ts`, loaded only with `OA_DATABASE_URL`): the catalog's SQL is written once, for
    SQLite and D1, and `postgres-sql.ts` rewrites it (placeholders, `json_each`, `INTEGER` as `BIGINT`, …). A new query
    has to stay within what it knows; `test/postgres-catalog.test.ts` runs the catalog's tests on Postgres. Every write
    goes over one connection, the one that holds the site's advisory lock: when the session ends, Postgres frees the
    lock and no write of that host can land any more. Reads use a small pool.
  - *One active host* (`lease.ts`: `SiteLease`; `front.ts`): with Postgres, the listener opens before the lock is held,
    says `standby` on the health check and holds requests until the host opens. With SQLite, `host.lock` in the data
    folder is locked, and a second host refuses to start.
  - *Artifacts in an object store* (`artifact-folders.ts` over `object-store.ts`; `azure-blob.ts` with
    `OA_ARTIFACTS_URL`): everything on the host still works on a plain folder. Ask `folders.ready(id)` before using one,
    `await folders.saved(id)` before telling a client that something is saved, and call `folders.changed(id)` after
    other writes. A save uploads contents by their SHA-256, then the index with `If-Match`, then deletes what nothing
    names; a refused index means that another host took over, and this one ends. A copy that differs from the store and
    is not known as this disk's own goes to `set-aside/`, never away; a save whose answer was lost is remembered
    (`tried`), since the store may have it. Published types' packages are kept beside them
    (`site-types.ts`). Another store is another `ObjectStore`.
  - `azure-identity.ts` gets managed identity tokens for both, with no Azure SDK.

- **Page artifacts on the Node site** (`packages/host/src/node/frames.ts`, `core/page-host.ts`): the rooms send
  `/page/…` on an artifact's content host (the inner shell and its API, under the viewer's page token) and every page
  host (`<idlabel>--<opaque>`, the page's files) to a frame engine, everything else to the type server. The engine
  runs one `FrameCore` per artifact with a site `FrameEnv`: the viewer from the page token and the live role
  (viewer→`view`, commenter→`view`+comments, editor→`admin`, owner→`owner`; guests marked), `withholdIdentity`,
  `restricted`, no watcher (Link pushes and the site MCP's writes call `noteChanges`), `people()` the owner and user
  grants, the network policy of `OA_PAGE_NETWORK` and `OA_PAGE_CDN_ORIGINS` (`installedTypeCsp`), wakes and touches through the rooms' type API
  (the outbox, as built-in types). The opaque part is an HMAC of the signing key over artifact, principal and site
  epoch (24 base32 characters); an index under `<dataDir>/page-hosts/` maps it back, and every request checks the HMAC
  and the live role again. `hostKindOf` names page hosts (`kind: "page"`), TLS ask allows only placed ones, and with
  `OA_CONTENT_SAME_SITE` the engine is off unless `OA_SAME_SITE_PAGES` turns it on (`runsPages` in `core/config.ts`, for
  both hosts; published types ask `runsPublishedTypes`, never true there). The site MCP's `publish` takes `capabilities` for a page (owner only);
  `link.import` and library uploads take a page by its `.artifact.json` (`importArchive`'s `markerTypes`).

- **Site discovery** (`packages/host/src/core/app/discovery.ts`): `GET /.well-known/open-artifacts` on the app origin of both hosts (answered in `createAppHandler`, ahead of the cookie guard, never on a content host), built with `buildSiteDiscovery` from `OA_APP_ORIGIN`, `OA_SITE_NAME`, `OA_SITE_ICON`, `OA_PUBLIC_ACCESS`, `OA_LINK_MAX_ROLE` and `OA_SHARE_PEOPLE` (`live.people`); `link.hello` gives the same name as `site: {name}` (`siteNameOf`); the per-account `capabilities` of `link.hello` come from the plugins' `capabilities` hook (`accountCapsOf`, checked like a client reads it, fails open). Reference: `docs/spec/site-discovery.md`.
- **Site identity on pages** (`packages/host/src/core/site-identity.ts`): the app origin's pages carry the site's name and icon. `pageSiteName` (a plugin's `ui.brand.name`, else `OA_SITE_NAME`, else none: not `siteNameOf`'s host fallback) titles the home page (`withTitle`, and `ShellCloud.siteName` in both boots for the scripts), follows the title of every `htmlPage` (`PageSite`, from `pageSite(ctx)`) and of a type's page, and names an untitled artifact's tab (`preboot.ts`, `TitleMenu.tsx`); the Shell's top bar reads `cloud.site.brand` only. `OA_SITE_ICON` goes into every `builtPage` (`withSiteIcon`, replacing the Shell's blank `data:,` and non-SVG `apple-touch-icon`; scripts untouched, CSP hashes computed after) and every `htmlPage`; `answerFavicon` redirects `GET`/`HEAD /favicon.ico` in `createAppHandler`, ahead of the plugins and the cookie guard, or answers 404 without an icon.
- **PWA installability and app-shell Service Worker** (`packages/protocol/src/pwa.ts`, `packages/shell/src/pwa-icons.ts`, `packages/shell/src/lib/pwa.ts`, `packages/shell/src/shell/home-screen.ts`, `packages/host/src/core/site-identity.ts`, `packages/daemon/src/daemon.ts`): `packages/shell/vite.config.ts` generates deterministic brand PNG icons into `dist/daemon/shell/pwa/` (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-touch-icon.png`). Both cloud hosts (`createAppHandler`, public and cookie-free ahead of auth/plugins) and the local daemon serve `/manifest.webmanifest` (`webAppManifest`) and `/sw.js` (`serviceWorkerScript`, `Cache-Control: no-cache`, `Service-Worker-Allowed: /`, `PWA_SW_CSP`). Home/Library pages link `/manifest.webmanifest` statically (a folder's listing for people who are not signed in links none: `start_url` `/` would ask them to sign in); Shell pages link it synchronously during `preboot` via `appManifest` except for hosted Design `#preview-` (which keeps its single `data:` manifest from `#212`), framed embeds, standalone type servers, and WebKit (`navigator.vendor`), whose Add to Home Screen and Add to Dock would otherwise open `/` instead of the artifact. A standalone type server serves the `apple-touch-icon` its page declares from its own `shell/pwa/`. `pageCsp` allows `manifest-src 'self'` on Home/folder pages and `manifest-src 'self' data:` on Shell pages. Top-level secure non-Electron tabs register `/sw.js` (`updateViaCache: 'none'`); the worker caches only public content-hashed Shell/home bundles and built-in PWA icons (skipping `no-store`), bypasses `/api/*`, `/auth/*`, `/s/*`, `/mcp*`, `/plugins/*`, SSE/Range/non-GET/cross-origin traffic, falls back to the network when Cache Storage fails, and returns a `503` fallback page (`offlineHtml`) only when a top-level document navigation fails on the network. That page tells three cases apart: no network (`navigator.onLine`), a site that does not answer, and, from the daemon's worker (`serviceWorkerScript(version, { local: true })`), a runtime that is not running, as after its idle exit. It speaks the language kept under the Shell's `LANGUAGE_KEY`, else the browser's, and while in view asks `HEAD /sw.js` (every 3 s at the slowest on this computer, 30 s on a site) to reload once the server answers, since the `online` event tells only of the browser's own network. `owner-access.ts` allows `/manifest.webmanifest` for signed-in owners while keeping its `service-worker` header rejection. On Cloudflare Static Assets, `deploy/cloudflare/asset-headers.mjs` marks hashed `/_open-artifacts/editors/<type>/assets/*` bundles `immutable` while detaching non-hashed files to `no-cache`, and `packages/type-server/src/http.ts` (`isHashedName`) recognizes both 8-char Vite hashes and 12-hex build hashes.
- **Sharing from the linked computer** (`link.share`, `packages/host/src/core/link/routes.ts`): `GET ?id=` answers the
  `ShareView` the site's own Share panel reads, `POST` a `ShareRequest` changes it, for the token user's own artifacts
  only. Both run the panel's code in `core/app/share.ts` (`shareViewOf`, `changeShare`: the same checks, `OA_LINK_MAX_ROLE`
  and `OA_PUBLIC_ACCESS`, the `share.change` guard with the token's agent principal and `via: 'link'`, the `share.change`
  audit entry with `actorKind: 'agent'` and the device's label, the `share.changed` event). They need the token's
  `share` scope (`LINK_SHARE_SCOPE`) beside `link`, else 403 `scope_missing`: device approvals from this version grant
  it and the approval page says so; older tokens and preset ones (`link-token`, the admin API) do not, and a refresh
  keeps a token's scopes (stored as JSON in `agent_tokens.scopes`, so no migration). `hello` says `scopes` and
  `features.share` (registered only with `LinkServices.share`, which the Node host gives from `rooms.connected` and the
  Worker from `ctx.connected`; the hub, which serves only the event stream, has none). MCP tokens never carry `link`, so
  the site's MCP still cannot change sharing.
- **The place through a sign-in** (`core/auth/return-place.ts`): the server never sees an address's fragment, but a
  browser carries it along a redirect whose `Location` has none. `KEEP_PLACE_SCRIPT`, on the sign-in page, a link's name
  form and the no-access page, adds the address bar's to every `return_to` marked `data-keep-place`; the Shell's **Sign
  in** does the same (`signInHref`). From there it is part of `return_to` (`safeReturnTo`, the flow cookie, a plugin's
  `returnTo`). Not `#key=`, and nothing `safeReturnTo` would refuse the whole address for (a backslash, over 2048
  characters). `soleRedirect` shows no page, so a place it is given only in the address bar is lost at a provider's page
  that asks for something.
- **Guests switch** (`OA_GUESTS`, default on): off, `/s/<token>` (an artifact's link) answers 303 to sign
  in with `return_to` the same link, for GET and the name form's POST, writing no guest and no cookie; `authenticate`,
  the Library stream and `sharedRole`'s guest line ignore guests (`guestsOn` in `core/auth/session.ts`); a role for a
  guest without an account is refused 400 `unsupported` while such guests stay listed (inactive) and removable.
  Discovery says `live.guests: false` and forces it on a plugin's `capabilities.live`.
- **People switch** (`OA_SHARE_PEOPLE`, default `email,domain,group`; empty or `none`: none; `HostConfig.sharePeople`):
  `checkChange` (`core/app/share.ts`, behind `artifact.share` and `link.share`) refuses a grant or role change of a kind that is off, 403 `not_granted` with a sentence,
  before anything is written (a `user` subject counts as `email`, `peopleKindOf`); removing one is allowed.
  `sharedRole` skips grants of a kind that is off (`peopleKindOn`), so they stay listed but give nothing. Discovery
  lists only the kinds that are on (none: no `people`), and `accountCapsOf` drops the others from a plugin's
  `capabilities.live.people`.
- **Sign-in through plugins only** (`OA_AUTH=[]`, `core/config.ts`): no built-in provider, so no owner key
  (`POST /auth/owner-key` is a 404) and no `OA_OWNER_KEY`. `signInMethodsProblem` needs a running plugin with
  `auth.signIn` or `auth.authenticate` (`Plugins.hasSignIn`, `.hasAuthenticate`): `startHost` throws a `ConfigError`
  without one, `plugin check` reports it, and `createAppHandler` answers every request 500 with the sentence (a
  Worker's report). `soleRedirect` (`core/auth/routes.ts`): with exactly one redirecting method (one OAuth/OIDC
  provider or one plugin `auth.signIn`), `GET /auth/sign-in` answers 303 to its start with `return_to`, unless
  `choose=1` or signed in; callbacks answer the sign-in page themselves (reason, "Try again with …"), so a failing
  provider cannot loop. A plugin with `auth.signIn.state: true` gets a `randomToken` state sealed in the flow cookie
  (`sealFlow`, provider `plugin:<id>`) at start; the callback opens it with the `state` query parameter (`openFlow`),
  then records the state once (`useOnce` in `core/plugins/kv.ts`: an `INSERT … ON CONFLICT DO NOTHING` into
  `plugin_kv` under `plugin_id` `host:once`, expiring with the flow, purged by `purgeExpiredPluginKv` in the upkeep of
  both hosts; a second use is `bad_state`) before calling `finish`, clears the cookie, and falls back to the flow's
  `return_to`. The built-in OAuth/OIDC callbacks record nothing: the provider's code is single use. `start` and
  `finish` get `language` (`en`/`zh-CN`, from `pageLanguage`, feature `auth.signIn.language`). `finish` may answer
  `{reject}` (`SignInError` `plugin_refused` with the plugin's sentence).
- **Account linking** (`OA_ACCOUNT_LINKING`, `core/auth/accounts.ts`): `email` (default) links a new identity to the
  user holding its verified email; `off` finds users only by `(provider, subject)` and moves a verified address to the
  user who signs in proving it (`claimEmail`: the old holder's `email` emptied, audited `user.email_moved`), since
  `users.email` is unique and grants by email, invitations and `OA_OWNERS` follow the address.
- **Plugin host calls** (`core/plugins/site.ts`, `registry.ts`): `ctx.host.users.bySubject` (`findIdentity`),
  `ctx.host.users.endSessions` (`Catalog.endUserSessions`: revokes agent tokens, deletes sessions; audited
  `user.sessions_ended` as the plugin) and `ctx.host.usage` (`countOwnedArtifacts`, outside the trash; `bytes: null`,
  sizes are not in the catalog).
- **Site types** (`packages/host/src/core/catalog/site-types.ts`, `core/link/types-routes.ts`,
  `packages/host/src/node/site-types.ts`): migration 10 adds the `types` table (uid primary key, id unique, version,
  publisher, visibility, sha256, capabilities, network, `unpublished`). `SiteTypes` holds the rules, pure over a
  `SqlDriver` (`plan`: built-in, reserved and taken ids, uid and version shape, who manages it, same version other bytes;
  `mayPublishTypes` for `OA_TYPES_PUBLISH`, forced `off` with `OA_CONTENT_SAME_SITE`, `OA_SAME_SITE_PAGES` or not; `mayListSiteType` /
  `mayDownloadSiteType` for visibility; unpublish delists while `artifactCount` > 0, else removes). The Link routes
  `types.import` (policy, `SiteTypeServices.read`, `plan`, the `type.publish` guard, `store`, `save`, `activated`, the
  old version's files removed, audit), `types.list` (with `THIRD_PARTY_NOTICE`), `types.archive` and `types.unpublish`
  are registered only with `LinkServices.siteTypes`; `hello` then says `features.types` and `typesPublish`. The Node
  side reads a package with the server-sdk's `checkTypePackage` (the daemon's install check), keeps only page-kind
  types (no `entry`, not `style: "page"`, a declaration), unpacks it `0644` into
  `<dataDir>/types/<uid>/<version>/files/` with `package.oatype` beside it, and gives the frame engine one
  `SwappableSource` per id (`withSiteTypes`; fingerprint `uid@version:sha`): `FrameEngine.typeChanged` updates the CSP
  (`installedTypeCsp(row.network)`, never `OA_PAGE_NETWORK`) and reloads open pages. A catalog artifact runs restricted
  under `/page/` (`rooms.pageFor`), with its type's declared capabilities. Imports (`importInto`, `siteTypeImport`)
  take a catalog type by `.artifact.json` `type` plus `typeUid` (`type_missing`, `type_mismatch`; a delisted type
  takes no new artifact). The site MCP adds `third_party_notice` (`THIRD_PARTY_NOTICE` + `PAGE_CONTENT_NOTICE`) to
  results about such an artifact (`McpServices.publishedType`). The daemon: `isSiteKindType`, `typePublishRefusal`
  (user, extra and trusted-project types only), `packTypeBytes`, `LinkHub.publishType` / `unpublishType` and
  `publish(…, {withType})` (the type first with `link` visibility when the site lacks it), the Library routes
  `types.publish` / `types.unpublish` (refused with `X-Open-Artifacts-Agent` in `typesRefusal`, as is
  `artifacts.publish {withType}`); automatic publishing skips custom site-kind types.
  On the app origin (`core/app/site-types.ts`; `siteTypeRoutes(router)` is mounted by the platform beside the Link API, the Node host's only with `link.siteTypes`, and reads `AppServices.siteTypes`): `GET types` / `type` /
  `types.package` and `POST types.update` / `types.unpublish` (`SITE_TYPE_ROUTES`), and the type page `GET /t/:id`
  (the home bundle with `HomeBoot.typePage`; `isPagePath` covers `/t`). `seeSiteType` is the one gate: download rules,
  anonymous only for `link` with `publicAccess`, else `noSiteType` (401 signed out, the same 404 body otherwise; the
  page turns the 401 into a sign-in redirect). Widening visibility needs `typesPublishRefusal === null`; audited
  `type.visibility`. `unpublishSiteType` and `siteTypePackageResponse` (zip, attachment, nosniff, no-store,
  `TYPE_PUBLISHER_HEADER`) are shared with the Link routes. `SiteTypeServices.skill` reads the SKILL.md the manifest
  names (`SITE_TYPE_SKILL_MAX`). The site MCP (`core/mcp/tools.ts`, `McpServices.siteTypes`: `skill`, `scaffold`)
  lists the listable, non-delisted catalog types that do not shadow a built-in one (`source: "site"`,
  `published_by`, `third_party_notice`), creates them (`scaffold` writes `.artifact.json` with `typeUid` and
  `typeSource`; instructions = notice + SKILL.md) and refuses a delisted one (`not_granted` to managers,
  `type_missing` otherwise); its initialize prompt names built-in types only. The Shell home (`lib/site-types.ts`,
  `home/components/SiteSettings.tsx`, `home/components/TypePage.tsx`) draws the published catalog (`cloud.siteTypes`)
  and the type page as text. On a one-domain site, `homeBoot` gives only signed-in site admins `cloud.builtinTypes`,
  the IDs and titles of the built-in editors from Node's type registry or the Worker build. Settings → Types draws
  those rows directly, without requesting the published catalog. The daemon
  installs from `https://<site>/t/<id>` (`siteTypePageOf`): `LinkHub.siteTypePackage` uses the remote of that exact
  origin (`LinkClient.typesArchive`), else the public `types.package` address without credentials
  (`fetchTypePackageAnswer`); 401/403/404 become `unauthorized` / `not_granted` / `not_found` with the fix, the
  preview carries `site {origin, publisher, remote}`, and the page's address is the recorded source that
  `types.update` reads again. To someone signed out, a publisher named by an email address is not named
  (`publisherNameFor`).
  `GET types.sites [?remote=]` (daemon Library only; no MCP tool or CLI command) lists each signed-in remote's
  `types.list` through `LinkHub.siteTypeLists`: remotes in parallel, each with its own deadline
  (`OPEN_ARTIFACTS_SITE_TYPES_MS`, default 5 s) and its own `error` + `code` (`unreachable`, `timeout`, `signed_out`,
  `unsupported`, `refused`, `error`), delisted types dropped, fields capped and made plain text (`siteTypeListed`), the
  page built from the remote's origin (`<origin>/t/<id>`), nothing cached. `siteTypeStanding` matches by uid:
  `published-here` (a non-installed local with that uid), `installed` (an install with that uid and the listed
  sha256), `update` (an install with that uid, other bytes), `clash` (a different uid holds the id), else `new`. Agents
  may read it as they may `types.preview` (`typesRefusal`: origin and cross-site checks); the answer always carries
  `THIRD_PARTY_NOTICE`. The library page's Templates (`packages/library-page/src/gallery/`, each site in its source menu) reads it
  when the view opens and installs through the same confirmation (`settings/TypeDialogs.tsx`: `types.preview {url}`,
  then `types.install`); Settings → Types links there (`SiteTypes.tsx`, its logic in
  `settings/logic/connected-site-types.ts`, lists them only where the host has no Templates).
  The Cloudflare host keeps the catalog too (`packages/host-cloudflare/src/site-types.ts`): `SiteTypeServices` over D1
  (`type_packages`, `type_package_chunks`: 768 KiB chunks, 16 MiB a package, a version served only once `complete`),
  made on first use; an artifact's object copies its type's served files into its own SQLite (`catalogFrameTypes`,
  keyed `uid@version:sha`, a second `RoomFrameTypes` source after `bundledFrameTypes`); a changed row reaches rooms
  through the hub (`/types/watch`, `/types/changed` → the room call `type-changed`), with the room's own row check as
  the fallback (2 s per request, 30 s while pages are connected). While the site runs published types (`site.runsTypes`, never under
  `OA_CONTENT_SAME_SITE`) it registers its own `GET types.package` before `siteTypeRoutes` (the package streamed from
  D1: `HEAD` from the `type_packages` head row, `GET` `READ_BATCH` chunks per query through a `FixedLengthStream`, the
  sha256 checked before the last chunk is sent) and passes `AppServices.siteTypes` and `McpServices.siteTypes`: `skill`
  reads the `type_skills` row kept when the version is stored (an older version's is read from its package once, then
  kept), and `scaffold` asks the artifact's room (`RoomClient.create` with `typeUid` and `typeSource`) to write the
  marker `scaffoldArtifact` writes. `mcpDispatch` reads the rows again for each `POST /mcp` (`publishedTypes(true)`,
  for the synchronous `publishedType`). The `core/` routes, page and MCP code are platform-neutral.

- **The frame core** (`packages/server-sdk/src/frame/`): `core.ts` (`FrameCore`, `mountFrameCore`) serves one
  artifact to any number of viewers from plain data (`FrameRequest` → `FrameReply`; `connect` for an event
  connection) and takes everything about where it runs from a `FrameEnv` (`env.ts`): the viewer of each request, the
  shell and page origins, admission, the type's files, the client files, the change watcher (null: every write goes
  through the core, a host's own writes come in by `noteChanges`), restricted or not, and the stores' `PathGuard`.
  For `hot.accept`, `FrameCore` compares the last announced file manifest with the next one. This keeps late watcher
  events from reporting an unchanged `index.html` and includes external edits that arrive during a publish. A call to
  `artifact.sync()` reads the current version and file list together without advancing the announced version.
  A restricted page whose origin is one the inner shell uses is refused at mount (`same_origin`). `local.ts` is
  frame-host's environment (`localFrameEnv`: loopback admission, the owner as every viewer, the type folder,
  `CLIENT_DIR`, `fs.watch`) and its Node HTTP adapter (`FrameSite`, `mountFrameSite`). The system can drop what
  `fs.watch` should tell, and never tells of a write made while it sets the watch up, so `FolderChanges`
  (`folder-changes.ts`) also compares the artifact folder's files by size, times and file number 0.3 s and 1.5 s after
  the start and then every 3 s (less often in a folder of very many files). `core.ts` imports no Node-only
  module (`test/frame-env.test.ts` walks its import graph). `FrameEnv.originsFor(req)` gives one request's shell and
  page origins: frame-host reached by name (`<label>.type.localhost:<port>`, `<id>.frame.localhost:<port>`, any port,
  from the daemon's forward) answers with that pair, and the core trusts only that request's pair for its session,
  boot and CSP; a snapshot keeps the fixed pair.
  **A page on the local network** (`frame/network.ts`, `FrameSharing`; the built-in `page` type only, `share` in `entryOf`):
  the links and guests are `LanSharing`'s, with `content`, a second port that serves the page's own origin while it is
  shared (kept in the sharing file, so it is the same after a restart). A guest is a `FrameViewer` with `network`, and
  the core decides per viewer: `withholdsFrom` and `scopesFor` (who learns names), `grantsFor` (less
  `OWNERS_CAPABILITIES`: `sample`, `mcp`, `media`, `embed`), `stubsFor` (what a declared one of these answers instead),
  `sameOrigin` (cookies go to every port at an address, so a guest's write and event stream need the inner shell's
  `Origin`), and `keepToGuest` (no other site may load or frame what they are sent). Before a guest's `artifact.publish`
  writes, `FrameEnv.beforeGuestPublish` asks the daemon (`type.touch` with `guestPublish`): `GrantStore.guestEdited` takes
  back what the person allowed the page, the open questions about it close, and `ArtifactRecord.guestEditedAt` is set.
  From then on `lookupSampleGrant` is asked `ownOnly` (a type's or everyone's permission does not cover it) and an
  agent's reads carry `GUEST_CONTENT_NOTICE`. When the daemon does not answer, nothing is written.
  The `snapshot` action of page-kind types is local too: `frame/snapshot-action.ts` (`localFrameActions`, what
  frame-host passes; the core's `frameActions`, which a hosted site serves, has no `snapshot`) and the camera
  `src/snapshot.ts` (headless Chrome over CDP, shared with `type-server`, which re-exports it). Every headless Chrome
  open-artifacts starts (this camera, a doc's PDF export, Motion's `stills`) is reached and ended through `./chrome`
  (`src/chrome.ts`): the DevTools address is read from stderr or from the profile's `DevToolsActivePort`, a start that
  exits 0 is waited past (on Windows, Chrome started by an elevated process starts itself again without the
  elevation, and the browser is a process nobody here started), and the browser is ended with `Browser.close`, waiting
  for the process DevTools names (`SystemInfo.getProcessInfo`) to end, before the child is stopped and the profile
  removed. The camera loads the
  inner shell at `/snapshot/<one-time credential>/` (`FrameSite.beginSnapshot`, claimed only while the visit lasts):
  a viewer of its own with the owner's level whose calls pass a read list (`SNAPSHOT_READS`) and are refused
  otherwise, with a quiet event stream (`hello` only, never the core's `connect()`: no peer, no reload). The shell
  marks `<html data-open-artifacts-shell="revealed|problem">`, which is what the camera waits for. Pictures go to
  `<root>/_agent/snapshots/`, which is never served, archived, duplicated, synced or counted as content.
  The page's frame is another site than the inner shell, so Chrome runs it out of process: `src/snapshot-look.ts`
  attaches to it (`Target.setAutoAttach`, each frame paused until watched) and reads, over CDP rather than in the page,
  the page's failed loads (status 400 or more, or a network failure, the runtime's `/_runtime/` and `_files.json` left
  out, another site not reached marked as such) and its console errors, by the origin of the document or script
  context. It lists what can be clicked with a script run in that frame, and makes the `clicks` with
  `Input.dispatchMouseEvent` on the top page at the element's place plus the frame's (`DOM.getFrameOwner`,
  `DOM.getBoxModel`), a picture after each. The action writes out characters that show nothing in all page text it
  returns and keeps that text within 20,000 characters.

- **Enforcement in the frame core**: every call is checked on the server against the request's `FrameViewer` (its
  `level`, `view < interact < admin < owner`, and `canComment`), never against what the page or the inner shell
  says. `access.ts` holds the rules as pure functions (`test/frame-levels.test.ts` runs every level against every
  rule kind); `core.ts` applies them (`test/frame-site.test.ts` runs several viewers on one instance):
  - `db`: the declaration's `rules` (`{path, read?, write?}`; `{self}` subtrees; the `self` level nobody holds; the
    built-in `data/users/{self}`, so another viewer's `data/users/<id>/` is private, the owner's view included, unless a
    rule at `data/users`, or a rule at `data` beside `data/{self}` (`data/users` is then a sibling's subtree), opens it). With
    no rules, `view` reads and `interact` writes. A refused read looks like a missing document (`get`, `query`, whose
    limit counts only readable rows), a refused write is `invalid_argument`, and change events reach a connection
    only for paths its viewer may read. A lease's holder is the viewer's id plus the page's string; a busy answer
    names the holder only when it is the viewer's own (another tab). Rules that break the grammar fail closed (only the owner reads or writes).
    A `set` with `merge: true` is a write like any other, merged by `DbStore.merge` over the stored document, never in the page.
  - `artifact` publish, sync and edit: `admin` and up (`not_writer`); on a site `{artifact: {publish: false}}` makes
    them `not_granted` for everyone (locally the declaration is not read for it, as before). The `title` and
    `agent`/`activity` routes follow the same levels.
  - `assets`: granted at `admin`, or at `interact` with `{assets: {upload: "interact"}}`, checked before an upload's
    body is read; the blob's metadata records its `uploaders` (the same bytes from two people are one asset both
    claim; older metadata's single `uploader` reads as one claim, none as the owner's). Below `admin` a viewer lists
    only what it claims and deletes only its claim (`not_uploader` without one), the bytes going with the last claim;
    an editor's delete removes the asset.
  - `comments`: granted only with `canComment`, authored as the viewer; resolve, move and delete need the thread's
    starter or an editor (`forbidden`); comment events and counts go only to viewers who may comment. On a site the
    threads a page gets (`list` and every answer that carries a thread) name an author only under the `profile` scope
    and carry its `principal` only when `user` is declared; the viewer's own messages carry `author.mine`. The inner
    shell's own comments UI marks its calls `shell: true` in the `/api/frame/cap` envelope (a call it relays from the
    page never does) and gets the threads as stored.
  - `user`: where `FrameEnv.withholdIdentity` (a site), name and avatar only under the `profile` scope, email only
    under `email` (in `session.me` too); `profiles`, `search` (only under `profile`, for a viewer who edits or
    comments) and `access` answer only about `FrameEnv.people()`. Locally as before: names, no email, an empty search.
    `profiles` with `roles: true` adds `roleWords` (`access.ts`) from each person's level and `canComment`, for an editor under
    `profile` and at most 32 people a call; a site fills `canComment` in `framePeople`, clipped to the roles the viewer may see.
  - `room`: on a site, `from` (and the publish echo's) is the viewer's own connection (a client id that is not one
    sends nothing; locally the id as given, as before); on a site `by` only
    when `user` is declared and names only under `profile`; topics are `admin`-only unless
    `capabilities.room.topics` opens one to `interact` (`not_permitted`).
  - The owner's agent (`comments.sendToAgent`, `room.sendToAgentSession`, `/agent`): an editor who may comment.
  - Origins: the page's origin answers from `FrameEnv.reader` (the page's own read-only token, never the viewer's;
    `GET`/`HEAD` of files only), and a viewer marked `readOnly` is refused on every inner-shell route, the event
    stream and WebSocket included; `/_blob/<id>` on the inner shell's origin is served only once admitted; both
    origins send `Referrer-Policy: no-referrer` (the page frame keeps `referrerpolicy="origin"`, so the page origin
    still sees who framed it). `FrameEnv.pageOrigin(viewer)` is the origin the inner shell frames
    the page on (`session.contentOrigin`): a site puts the page's read-only token in it as a host label and resolves
    the reader from `Host`, since the page's own addresses are root-relative; the session refuses one that is a shell
    origin.

  On this computer the one viewer is the owner and may comment, its reader is the owner, its people are itself, and
  identity is not withheld, so what a page can do here is unchanged.

## Live document sync (`db`)

`whiteboard`, `data` and `motion` pages edit `<root>/db/` through the runtime's `db` capability
(`packages/runtime/src/capabilities.ts`), synced by `@openartifactsai/live-store` (`packages/live-store/src/engine.ts`):
what the page shows is the server's documents with the page's own unsaved and unanswered writes on top.

- **Order**: the type server's `DbHost` (`packages/type-server/src/db-host.ts`) keeps `{epoch, seq}`: a random epoch per
  instance, and `seq` counts its change events. Events carry it; so do write answers (`{epoch, seq, documents}`, each
  written document as stored, `null` when absent) and listings (`db.listing(collection)`: `{epoch, seq, documents}`).
  The engine keeps, per document, the newest `seq` it has taken and ignores anything older. Events arrive in order on
  one stream; a write answer or a listing can arrive before or after events about older or newer changes, and the
  `seq` sorts them out (a deleted document is not brought back, an agent's edit merged into a write shows at once).
- **Reconnects**: every event stream starts with a `db` event `{changes: {}, resync: true, epoch, seq}`. When the
  events heard or the listings already reach that `seq`, nothing was missed; otherwise (or on a new epoch, after a
  restart) the engine lists the collections again in the background, with editing still open.
- A store without an order (a plain `DbCapability` with no `epoch`/`seq`) still works: write answers are then held
  over later events for a few seconds, as before.
- A Shell can outlive a daemon upgrade (it frames the page across reconnects), so a new page may talk to an older
  broker that does not know `db.listing` and refuses it as `invalid`. The engine then asks `list` instead and keeps to
  it (`listCollection` in `engine.ts`; `e2e/shell-save.test.mjs` (c)).
- Whiteboard inks are ordered by `at`; `addInk` stamps one past the newest so a page with a slow clock still lands last.

### Dashboard navigation and presence

The page publishes its current view to the agent separately from the position shared with readers.
`packages/data-core/src/room.ts` accepts the navigation fields used by followers. The type server supplies the
viewer identity and caps the payload. The Shell relays `follow` and `lead` from the people menu. The Data editor
resolves a tab, finds a nearby element and applies a relative scroll position. Local input ends following.
An agent's `show` can supply `at`, `in` and `filters`. The server removes filter values for other viewers.
The live page applies those choices without rewriting `dash/params`. For embedding and address handling see
[the Shell protocol](../spec/embed.md).

The Data editor loads one language pack at startup and keeps page code, ids and data in their original form.
File validation and the owner's browser report are separate. The type server includes `pageCheck` in the check
response and compares the report time with file changes. The first visit between turns records failures only.

### A page after the service started again

A page's address has a token (`/<type>/<token>/`): it is the right to edit, so it is never kept on disk. It is an HMAC
over the release, the type and its files' stamp, and the artifact and its folder (`lastingName`,
`packages/daemon/src/home-key.ts`), with the key of `<home>/home-key.json` (0600, made once). The daemon passes it when
it opens a page (`page` of `OpenRequest`), so the same release gives the same address after a restart, while a type
server started on its own makes a random one. So does an artifact opened again after it was closed on a running server
(a pull it has to read anew, another folder, a restriction lifted): a page from before then says that it ended. The server
keeps that in memory only, and gives the named address again once it has started again. Who can read the key can read `daemon.json` and the artifacts too. A page
left open sends its calls again once the server has the page open: `_api/*` answers a marked 404 (`reason: 'not_open'`)
for a page that is not open yet, `createLocalProvider` asks the Shell's broker (`onNotOpen`), and that has the daemon
open it (`openForCall` in `actions.ts`) before the call goes out again. Nothing in the page is loaded again.

When the address does change, a Shell left open asks for the address again (`packages/shell/src/shell/moved-page.ts`,
`checkPageAddress` in `actions.ts`) when the daemon's shared event stream opens again, or when the page's provider was
cut off and its server answers `_api/session` with 404 (`onNotOpen` of `createLocalProvider`, only given by the Shell's
broker). The same address: nothing happens. Another one: the page opens there in place, so a view keeps what it was
opened with; it stays, with `pageMoved` and its line at the top (`PageEndedNotice.tsx`), while the page reports work that
would be lost (`leaveLosesWork`, or `saving`, `waiting`, `unsaved`). An editor that keeps unsaved work in the browser
keys it by artifact and viewer in the Shell, never by the page's path (Design: `stashKey`). The harness kit takes an
app's views back after a reconnect (`view.resume`: `EmbedViews.resume` in `harness-embed.ts` checks the ticket itself,
whose second half is an HMAC over the release, the harness, the artifact, the session and the first half, so the daemon keeps no list
of tickets), and says which of them ended (`view_ended`, `viewsBack` in `packages/harness-kit/src/harness.ts`). The
Shell's channel asks until a daemon answers (`comeBack` in `packages/shell/src/shell/view-channel.ts`), and stops after
90 seconds of refusals. See
[embed.md](../spec/embed.md#when-the-service-starts-again).

## Project file sync (`files`)

`design` and `slides` keep their project as files under `<root>/project/`, saved and merged by editor-kit's
`createProjectSync` (`packages/editor-kit/src/project-sync.ts`): a debounced save with `ifMatch` on every file, a
conflict merged and retried, and each `files` change event read and merged in place.

- **Reconnects**: changes made while the page's event stream was down are not sent again. When the stream opens after
  it had been open, the local provider tells file listeners with `{changes: {}, resync: true}`
  (`packages/runtime/src/local-provider.ts`). `createProjectSync` then catches up: it waits for a save in flight and
  holds new ones, compares the listing with the hashes it holds (deleted files included), reads every changed file,
  and merges them as pushed changes. A failed listing or read leaves the project as it is. The camera, the selection
  and open drafts stay; the Shell's Refresh still reloads the frame.

## Sharing to the web (`webshare`)

One artifact gets a read-only link at a share service: the official one (`https://open-artifacts.ai`) or another site
the person added ([Sites](#sites-and-an-artifacts-shares-on-them) says how sites are kept; `share.endpoint` is the older
key for the address). The person decides it: the command line (`open-artifacts account`, `open-artifacts share`,
`packages/daemon/src/cli-share.ts`) and the Shell's Share panel ("Anyone with the link",
`packages/shell/src/lib/web-share.ts` for its states and sentences, `SharePanel.tsx` for the section) drive the daemon's
`webshare.*` routes; no MCP tool reaches
them (`Artifact import` only reads a share, below). Cross-origin requests are refused. Agent writes require delegation. Contract and shapes:
`packages/protocol/src/share.ts` and [docs/spec/share-service.md](../spec/share-service.md).

| Module (`packages/daemon/src/`) | Responsibility |
| --- | --- |
| `web-share-client.ts` | The service's HTTP API (`/api/v1`): meta, device approval, `/me`, shares, contents, uploads, commit. Never follows a redirect; turns `{error}` bodies into `OpenArtifactsError` with the extras in `current`. |
| `web-share-files.ts` | What of a folder is shared (the export's files minus history, comments, `_agent/` and dot files; uploads at `_blob/<id>`), the names left out, sha256s cached by size and mtime (once that mtime is settled: `keptHashHolds`), the listing digest. |
| `web-share-flatten.ts` | What a revision carries beyond the folder's own files. `snapshotPlan`: an artifact of a type whose page frame-host runs as it is (`isSiteKindType`, the type it was made with) sent to a service whose `meta.types` have `page` but not that type goes as a `page` (`flattensFor`); `snapshotListing` then adds the type's `index.html` and `artifact-type/` (no dot file, no link; sha256s cached apart, by type folder) over the artifact's own files at those paths. `_artifact.json` (`WEB_SHARE_ORIGIN_PATH`, an in-memory `SharedFile.data`) is the marker without its id, sent only when there is something to say: `flattenedFrom` with the declared capabilities, and the record's `template` unless the share leaves it out. A copy reads it (`copyPlan`, `copyTypeFinder`): that type's artifact again where a type of that uid is here, else a page with the safe capabilities and notes; `keptOrigin` puts `flattenedFrom` and `template` back after the folder is added. |
| `web-share-pictures.ts` | The PNGs a revision carries beside the folder's files (`_pictures/<key>.png`): `sharePictures` asks the type's own `export` action for them (`format: "article"` with `pictures.made`; a type without it has none), in `<home>/cache/pictures`, or the artifact's `_agent/pictures` when its server may write nowhere else, kept by key and pruned after a month unused. At most a minute; a failure is logged and the revision goes without them. `listingDigest` and `copyPlan` pass them over. |
| `thumbnails.ts` | `Thumbnails`: the card pictures in `<home>/thumbnails/`. `<id>.picked.jpg` (Edit thumbnail) wins; else `<id>.jpg`, the first captured picture that shows the artifact, which then stays: a later capture is dropped. A host that saw the artifact drawn says so (`artifacts.thumbnail` with `drawn=1`: the library page's store, whose hosts wait for `shownScript`); without it, a picture that is almost empty for its size (`almostEmptyPicture`) or of an artifact whose files are under 640 bytes is no thumbnail, also one an older version kept. The store (`library-page/src/store.ts`) takes one of an artifact that has none, unchanged for a minute, and of one with `thumbnailWanted`: another cover chosen in the editor (a design's `cover`, `db/film/cover.json`), which replaces the kept one, or a web share with no picture of the current content, kept beside it as `<id>.now.jpg` for the share's preview only |
| `web-share.ts` | `WebShareHub`: tokens (`share-accounts.json`, 0600, forgotten on a 401), sign-in polling, first share, update (only what changed is uploaded; restarted once if the folder changes meanwhile), stop, settings, refresh, list; `share-pending.json` (uncommitted first shares, deleted at start); `share-ended.json` (how a share ended without this computer stopping it, kept across restarts, with the share as the record kept it when it was removed; a removed share the service restored `pending` gets the next share's revision, so its link stays (a share kept on the record that the service answers `pending`, taken down and restored while nothing here asked, is ended as `removed` by `refresh` first); one restored `live` is taken back by the next refresh or share: kept on the record again from the service's answer, the ending forgotten, automatic updates armed again, and the snapshot folders that left it out when it was removed (the ending's `folders`, from `shareEnded`) told through `shareBack`; `recheckLeftOut(folder, site)` asks the service about those of one folder); auto-update (`fs.watch`, 30 s quiet, at most one start a minute per artifact, one at a time, backoff to 30 min, `rate_limited` waits for `retry-after` and shows only after three in a row, stops on failures waiting cannot fix); a live revision's missing preview (`ArtifactWebShare.preview`, the service's `content.preview`): `previewSoon(id)` (1.5 s later, coalesced, one at a time; called after the library's `artifacts.thumbnail` and `artifacts.thumbnail.pick`, a folder send for the shares it reuses, and a `refresh` that reads `content.preview: false`) runs `sendPreview`, which PUTs the current picture to the live content only while the share is not behind, once per revision per run, asking the service first for a share kept without `preview`; a refusal (an older service's `conflict`) is logged once. A share goes on the way it started (`ArtifactWebShare.flattened`: as a page, through `typeOf`, `type_missing` once the type is gone); `facts` says so (`flattened`) and names the `template`, which `settings` turns off and on from the next update (`ArtifactWebShare.template: false`). When a link ends by itself (`expires_in`, `ArtifactWebShare.expires_at`; lengths, limits and words in `packages/protocol/src/share-expiry.ts`): sent only to a site whose caps say `snapshot.expires` (`SitesHub.snapshotExpiry` reads the site once more before a refusal), and held to in the answer (`endsAsAsked`: a first share without an end is deleted before any upload); one timer (`watchExpiry`) reads a share again 5 s after its `expires_at`, at least hourly while one waits, 1 min doubling to 12 h while the service does not answer or still has it, and only the service's word ends it (`ended.status: 'expired'`). Events `webshare/progress` and `webshare/account` go to the Shell and the home page only. |

The record keeps `share` (`ArtifactWebShare`, with the listing digest of the last revision sent, so a restart tells
what changed while the daemon was off); `ArtifactView.webShare` shows it (the Share button and the library page mark
it). `ShellBoot.webShare` says the daemon offers sharing. With sharing off (`sharing.enabled` false, or the older `share.enabled`), stop, refresh,
list, status and the account still answer; share, update, facts, sign-in and settings are refused. Deleting a shared
artifact keeps its share (the record goes to the trash and can come back): the delete answer carries
`webShare {url, manage}` (the agent's, `web_share`). Tests use the fake service in `e2e/lib/fake-share-server.mjs` on
`127.0.0.1` (`packages/daemon/test/web-share*.test.ts`, `e2e/shell-web-share.test.mjs`, `e2e/share-flatten.test.mjs`).

### Sites and an artifact's shares on them

The site computes effective sharing from active direct and ancestor grants. The catalog batches those reads.
`ShareCloudView.shared` is independent of direct `access`. The panel also receives caller-visible `inherited`
sources without folder invitation URLs. Page hosts use a common named-member projection. The daemon tracks
publication separately from confirmed access on each site. The library can mark unconfirmed access without
classifying it as either private or shared.

The daemon asks each connected site for `link.artifacts?sharing=1`. The optional `shared` flag covers
only the token owner's own artifacts and requires the sharing scope. Older sites omit it. The list coalesces
concurrent reads and can display an unconfirmed result while waiting. A fresh panel read (`shares?fresh=1`)
obtains the details for one artifact.

An address locates the artifact. The Share panel and `share --status` only offer a viewer invitation by default.
The command filters role URLs in both text and JSON. An explicit role request must match the site's answer.

Sharing is one model: an artifact is shared **to a site**, in a **sync mode** (`snapshot`: the folder here is the
original, the share service's protocol above; `live`: the site's copy is the original, the Link, `link.ts`), with some
**access**. `packages/protocol/src/sites.ts` holds it: the site names (`LOCAL_SITE` = `local`, `OFFICIAL_SITE` =
`official`, added sites by `SITE_NAME`), `SyncMode`, the discovery document and its checks (`readSiteDiscovery`,
`buildSiteDiscovery`, `SiteCaps`, `SiteAccountCaps`, the fallbacks for servers without one), the settings' reading of the
older keys (`SharingSettings`, `sharingOf`), what a client keeps of a site (`SiteView`, `SitesView`), an artifact's share
on a site (`ShareTarget`, `SharesView`) and the two route families. The discovery document's reference is
[docs/spec/site-discovery.md](../spec/site-discovery.md).

| Module (`packages/daemon/src/`) | Responsibility |
| --- | --- |
| `sites.ts` | `SiteRegistry`: the one list of sites, always `local`, `official`, then the added ones in the order added. It is read each time from three places and none is moved into another: the settings through `sharingOf` (the `sharing` keys, and the older `share`, `cloud` and `remotes` keys), `remotes.json` (the sites connected through Link, with address and tokens, presets among them) and `share-accounts.json` (sign-ins to share services); a site's address (its origin) ties them together. `readSiteOffer` reads what a site offers (its discovery document, else `GET /api/v1/meta` for a share service and `/__open-artifacts/health` for a Link site, never following a redirect, with size and time limits) and keeps it a day, in memory and in `site-offers.json`; `capabilities` in `GET /api/v1/me` and `link.hello` change it for the account. A site whose document offers no live artifacts may name the account's Link endpoint in `GET /api/v1/me`'s `capabilities.live.api` (`accountLiveApi`): `liveOriginOf` uses it as the site's `liveUrl` while that account (`account.meUser` in `site-offers.json`) is signed in for snapshots; `sites.signout` drops it, and a snapshot sign-in as an account the site was not asked about yet reads the site again in the background. `GET /api/v1/me` (`web-share-client.ts`) says the client reads that address with `X-Open-Artifacts-Features: account-live` (`CLIENT_FEATURES_HEADER`, `ACCOUNT_LIVE_FEATURE`), so a site can leave `live` out for an older client; the header authorizes nothing. The default site (`defaultId`), the site a first snapshot goes to when none is named (`defaultSnapshotEndpoint`), `add`, `signIn`, `signOut`, `remove`, `setDefault`, `setSite`. |
| `shares.ts` | `Shares`: an artifact's shares on the sites, over three drivers that it wraps and adds nothing to: `local` (the type server's `/__open-artifacts/share`, kept in `.sharing.json`), `snapshot` (`WebShareHub`, the record's `share`) and `live` (`LinkHub`, the record's `remote`). At most one snapshot and one live share on the web per artifact; a second on another site is refused naming the first. `view`, `facts`, `start`, `update`, `settings`, `stop`, `refresh`, `stopAll`, `list`; what a site offers decides which `access`, `role` and `sync` are accepted (`unsupported`). `ArtifactView.shares` summarizes them. |
| `cli-share.ts` | The `site` and `share --site` commands and their text. `share` without a site-only option is the older path through `webshare.*`. |

Two route families, after `/api/open-artifacts.`, served by `Daemon.sitesCall` and `Daemon.sharesCall` and gated like
`webshare.*`: from the command line (the daemon token) or this daemon's own Shell and home page, never from an artifact's
page or another origin. For `X-Open-Artifacts-Agent` requests, the daemon checks the current grant for the operation.
Sharing access covers individual shares. Site administration and publishing live query rows require full access.
Each change leaves an `audit:` line in `daemon.log`. No answer carries a token.

| Routes | |
| --- | --- |
| `sites` (GET, `fresh=1` reads each site again), `sites.probe`, `sites.add`, `sites.add.wait`, `sites.add.cancel`, `sites.signin`, `sites.signout`, `sites.remove`, `sites.default`, `sites.settings` | The list (`SitesView`), what a site at an address offers before it is added, adding and signing in (a device approval, waited for in a loop), forgetting a sign-in, removing a site, the default site, and a site's switches (`enabled`, `stopShares`, `agentMayPublish`) or sharing as a whole (`enabled`, `autoShare`, `sync`, `syncEvery`). |
| `shares` (GET `id`), `shares.facts`, `shares.start`, `shares.update`, `shares.settings`, `shares.stop`, `shares.refresh`, `shares.list` | An artifact's shares on every site that is on, plus the ones that linger on sites turned off (`SharesView`); what the first-share question says; start, update (a new revision, or sync now), settings (`auto`, `allow_copy`, `expires_in`, a dashboard's `data`, and for `local` the general access and links), stop, read again (a snapshot the service took down too: on the site it was on, unless one is named, and taken back when the service restored it live), and every artifact of this computer shared anywhere or on one site. |

A site turned off (`sharing.sites.<name>.enabled: false`) answers 403 `site_disabled` to everything but `shares`,
`shares.stop` and `shares.refresh`, so what was shared before can always be seen and stopped; an unknown site is 404
`site_unknown`. `sharing.enabled` false refuses a first share on any site on the web (`share_disabled`) and stops automatic
updates and automatic sharing; `local` is not affected. The library list takes `sharing=shared|private` (shared on any
site, or on none).

**Settings** (`packages/protocol/src/settings.ts`, `SharingSettings`; `packages/daemon/src/settings.ts`, `config.ts`): the
person's own file only (`projectSettingsOf` ignores `sharing`). `sharing.enabled`, `sharing.defaultSite` (an empty string
is "none chosen": the older keys and the install preset are not read for it), `sharing.autoShare` (`manual`|`auto`) and
`sharing.sites.<name>` (`url`, `enabled`, `agentMayPublish`, `addedAt`), and `sharing.sync` (`auto`|`manual`) and
`sharing.syncEvery` (0, or 5 to 1440 minutes) for local copies. `sharingOf` reads the older keys where the new
ones are unset (`share.enabled`, `share.endpoint`, `cloud.default`, `cloud.publish`, `remotes.<name>.agentMayPublish`);
the daemon writes only the new keys (`saveSharingSettings`) and leaves the older ones. `config set` takes
`sharing.enabled`, `sharing.defaultSite`, `sharing.autoShare`, `sharing.sync` and `sharing.syncEvery`, and still takes `share.enabled` and `share.endpoint`,
which it writes as the new keys. Install presets add `OPEN_ARTIFACTS_DEFAULT_SITE` and `OPEN_ARTIFACTS_OFFICIAL_SITE`
(`preset.ts`). `LinkHub` keeps `remote add | list | status | remove | default | auto` and `publish | unpublish` working on
the same data: its default and automatic-publishing writes go to `sharing.defaultSite` and `sharing.autoShare`.

In protected mode `agentMayPublish` delegates only live publishing and withdrawal on the named site. The same
exception applies to `shares.start` and `shares.stop` for a plain live artifact. Conversions, invitations, types and
live data are outside the site grant. See [Owner access and delegation](#owner-access-and-delegation) and
`packages/daemon/test/two-way-site.test.ts`.

**A site with both ways on two origins.** The official site takes snapshots on its own origin and live artifacts where
its discovery's `live.api` says (`SiteRegistry.liveOriginOf`, `SiteView.liveUrl`); it is one site, and
`siteIdOfRemote` maps the remote of its live origin back to it, so `Shares` and the summaries show one card. Its two
sign-ins are kept apart (`SiteView.accounts.snapshot | live`). Capabilities come from the share service's `me` first,
then the Link's `hello`, which wins. `syncStanding(caps, 'live') === 'upgrade'` refuses a live share with 403
`upgrade_required` (`current.url`: the upgrade page); a live share the account may no longer change is
`ShareTarget.locked`; a site whose live links admit only signed-in people sets `ShareTarget.guests: false`.

**Turning a share into the other way** (`Shares.start` with the other `sync` on the same site, `toLive` / `toSnapshot`;
`ShareFacts.convert` says what would happen). Snapshot to live: publish, then `WebShareHub.setLiveUrl(id, url)` PATCHes
the share's `live_url` so its page redirects; a service without the field answers 400, which becomes a
`SharesView.warnings` line and leaves the live share in place. Live to snapshot, in this order, stopping at the first
failure with what was done: sync from the site, send the snapshot (update, or a new share), `setLiveUrl(null)`, then
unpublish. A failure partway keeps its own code and carries `current: ShareConvertFailure` (`{ step, done }`); a
warning also comes as `SharesView.warningDetails` with a `ShareWarningCode`. A converted share (`record.share.live_url`
and `record.remote` on the same site) shows as the live share with `ShareTarget.redirectedFrom`; stopping it stops the
snapshot first. Each conversion is an `audit:` line. An artifact waiting for automatic sharing (`LinkHub.autoState`)
shows as `ShareSiteView.autoShare` on the card of the site it goes to; a failed try tells the panel
(`LinkHubOptions.autoChanged` → `artifacts/changed`).

**A copy from a copy link** (`packages/daemon/src/share-copy.ts`; the link's parser `parseWebShareCopyLink` and the
shapes in `packages/protocol/src/share.ts`). Anyone may make one, an agent included: it reads a share, it shares
nothing. `fetchSharedCopy` reads `https://<host>/a/<id>/copy.json` (no redirect, no token, no cookie, a time limit per
answer and per file), then the manifest on the content origin it names, then every file from that origin, six at a
time, with `sec-fetch-dest: empty`, checking each size and sha256; the first failure stops the rest and nothing is
written. The files and a marker (`{type, release: type_release}`) become an archive in memory (`ArchiveEntry.data`),
and `Daemon.importArchive` takes it the way it takes a zip (`readArtifactArchive`, `unpackArtifactArchive` into a dot
folder, a new id; `type_missing` when no type of this computer opens it), then adds it, writing an `audit: imported
<copy link> (a copy of <share page>)` line. Two ways in: `Artifact {action: "import", source}` (`tools.ts`
`importShared`; the session owns the copy and it opens in the session's app) and `artifacts.import` with JSON
`{url, folder?}` (`open-artifacts import <copy link>`). Limits (`SHARE_COPY_LIMITS`, within the import's): 65,534 files,
256 MiB a file, 1,472 MiB in all. A revision's `_artifact.json` is read (at most 64 KiB, `readWebShareOrigin`) and
never written: `copyPlan` (`web-share-flatten.ts`) makes a page flattened from a type that type's artifact again where
`copyTypeFinder` finds a type of its uid here (its page's files left out), else a page with `flattenedFrom` and the
capabilities a copied page may have, the copy's `notes` saying which type and how to install it; a `template` goes into
the marker. Tests: `packages/daemon/test/share-copy.test.ts` (a copy-link service of its own on `127.0.0.1`),
`packages/daemon/test/share-copy-cli.test.ts` (the fake, a deck shared by the CLI and copied by the CLI and over `/mcp`; `e2e/share-copy.test.mjs` opens the copy in Chrome) and
`e2e/share-flatten.test.mjs` (a frame type's artifact shared as a page and copied back both ways).

**A copy of a design canvas, a slide deck, a design system or a page shared on claude.ai**
(`packages/daemon/src/claude-artifact.ts`). Claude's design canvases keep the files of the `design` type
(`project/canvas.json` and `.dc.html` artboards), its slide decks those of the `slides` type (`project/deck.json` and
`project/slides/<id>.html`) and its design systems those of the `design-system` type (`project/design-system.json`,
`tokens.json`, `README.md`, `components/`, `assets/`), and a page Claude made without a type is one HTML document, as a
`page` artifact is, so the same two ways in take their link, and so does the home page's Import from link: `packages/daemon/src/import-link.ts` tells a copy link from a
claude.ai link (`importLinkOf`, on the protocol's `importLinkKind`, else `invalid_argument`) and hands back either copy
in one shape (`fetchLinkedCopy`: the archive, title, audit label, `copied_from`, `files`, `bytes`, `notes`), which
`Daemon.importArchive` takes as above. `parseClaudeArtifactLink` (`packages/protocol/src/claude-link.ts`, which the
library page reads links with too) takes `https://claude.ai/artifact/<id>` or `…/code/artifact/<id>` (query and fragment dropped; that page is
`copied_from`) or the content origin `https://<uuid>.frame.claudeusercontent.com/…`. `fetchClaudeCopy` reads the page
without cookies; its `<html>` names the content origin (`data-frame-uuid`, `data-frame-uchost`), which must be exactly
`https://<that uuid>.frame.claudeusercontent.com` (else `download_failed`, nothing read from it). On it, `/_f/current/`
redirects (302) to `/_f/<ver>/`, the one redirect taken and only to the same origin; 403, 404 or 410 there or on the
page mean the artifact is not shared publicly (`not_found`, with a fix: ask the owner to share it with anyone who has
the link), and a Cloudflare challenge (`cf-mitigated: challenge`) is `download_failed`. `/_f/<ver>/_files.json` lists
the version's files, as a list of paths or an object of `{size, sha256}` per path (then checked,
`checksum_mismatch`). claude.ai serves every HTML file of a version (`.html`, `.htm`) with its runtime block right after
`<head>` (at the very start of a file written without one), which the listing does not count: `fileOf` reads an HTML file whole (up to the file limit), leaves the block
out (`withoutClaudeRuntime`) and checks and copies what is left. The table `CLAUDE_COPIES` says which index file makes which copy: `project/canvas.json` a canvas
(type `design`, folder `claude-design`), `project/deck.json` a deck (type `slides`, folder `claude-deck`),
`project/design-system.json` a design system (type `design-system`, folder `claude-design-system`); the first in the
table that the listing has wins. Of these only `project/` files are read (`/_f/<ver>/<path>`, each path checked by
`webSharePathProblem`), not Claude's editor (`artifact-type/`, `SKILL.md`, the top `index.html`).

A page is `CLAUDE_PAGE` (type `page`, folder `claude-page`). Claude serves one as a single file: its `_files.json`
answers 403 or 404 once `/_f/current/` has redirected, and `/_f/<ver>/` itself is the document (HTML only, else
`download_failed`). `withoutClaudeRuntime` leaves out claude.ai's runtime, exactly the first block from
`<!-- frame-runtime -->` to `<!-- /frame-runtime -->` when it starts inside `<head>` or opens the file, and keeps the rest as served (a
page written as a fragment keeps the head claude.ai wraps it in) as the copy's `index.html`. An untyped artifact whose
listing can be read (an `index.html`, no `SKILL.md`, no `artifact-type/`; a page Claude built with its script beside
it, such as `index.html` and `app.js`) has its listed files copied at the copy's top, each HTML file without the
runtime block. The copy is named from the page's `<title>` (`titleInHtml`) and declares no capabilities: they are declared on
claude.ai apart from what the link serves, and its data stays there. When an HTML or JS file of it calls `use()` on
`claude` or `openArtifacts`, `notes` carry `CLAUDE_PAGE_CAPABILITIES_NOTE`, which tells an agent to declare the ones
the page needs with `Artifact {action: "publish", url, capabilities}`.

Anything else is refused with `unsupported`, saying what its files make it (an artifact of a type Open Artifacts does
not copy, or one with no `index.html`). For an artifact of another type, its `SKILL.md` (at most 256 KiB) is read, and
`claudeKindOf` tells the kinds whose content stays on claude.ai, what their link shares being only Claude's editor:
the front matter's `name` `pages` (the Claude Docs viewer, a doc), `sheets` (or, with no front matter, a `# Claude
Sheets` heading), `whiteboard` or `dashboard`. `CLAUDE_HELD` holds each one's refusal and its fix: a doc's tabs
exported as Word or Markdown and imported into a doc, a sheet exported as Excel or CSV and brought into a sheet, a
whiteboard downloaded as a PNG or redrawn, a dashboard rebuilt as a data dashboard from its sources. A `SKILL.md` that
cannot be read leaves the plainer refusal.

Then every upload the copied files name, as `/_blob/<id>` in a text file or as a `"blob": "<id>"` field in a JSON file
(the way a design system's `design-system.json` names its logos and fonts), is read from the origin's `/_blob/<id>`,
six at a time, and stored as `_blobs/<id>.<ext>` (the extension from its media type); a page's as `_blobs/<id>` with
`_blobs/<id>.json` (`{contentType, sizeBytes, createdAt}`), the way the page type keeps an upload. An id that is not 32
hex digits gets the first 32 hex digits of its bytes' sha256 and every reference is rewritten (in a JSON file, a
`"blob"` or `"id"` field naming it too); an upload the origin no longer has (403, 404, 410) is left out and named in
`notes`, which the tool result and the route's answer carry. The archive's folder is named from the index's `title`
(the kind's folder without one), with a marker `{type}` of the kind.
Same limits and time limits as a copy link (`SHARE_COPY_LIMITS`, 30 s an answer, two minutes a file); no token, no
cookie, `https` only (plain `http` only on loopback, where a page may name a loopback content origin, for tests); any
failure writes nothing. Comments and the artifact's stored data (shown only to signed-in viewers) are not copied. The
audit line reads `audit: imported <claude.ai page> (version <ver>)`. Tests:
`packages/daemon/test/claude-artifact.test.ts` (claude.ai and its content origins faked on `127.0.0.1`) and
`e2e/claude-import.test.mjs` (`e2e/lib/fake-claude-server.mjs`: a canvas, a deck, a design system and a page copied by
the CLI or over `/mcp`, each opened in the Shell with its uploads; one not shared, a whiteboard, a spreadsheet and a
Claude doc refused, only their `SKILL.md` read); the home page's import of one (a canvas, a deck, a page), its notes
and its refusals in `e2e/library-import-link.test.mjs`.

**A Motion film's source ZIP** (`packages/daemon/src/motion-source.ts`). `Daemon.importArchive` first hands every zip
to `motionSourceArchive`, which answers `null` for anything else (an artifact's archive, a zip it cannot read: the
archive import then says what it is). A source ZIP is one top folder holding `modules/scenes.json` and either
`film/meta.json` with `film/script.js` or `film.json` with `cut.js`. It has no `.artifact.json`. **Code** export
in `motion-export`'s `source/layout.ts` also writes assets, a readme and, when available, fonts, `index.html`,
`transcript.txt` and `score.mid`. The importer checks the archive limits (`ARTIFACT_IMPORT_LIMITS`, `checkZip`). Its files become the film's documents by `@openartifactsai/motion-core/film-store` (a dependency of the
daemon): `db/film/meta.json` (`{v, title, updatedAt}`, from the meta's `title` and `updatedAt`, or `film.json`'s
`created`), `db/film/script.json` (`{code}`), `db/modules/<name>.json` (`{kind, text}`, the kind from the name's
ending by `moduleKindOfFile`; over 200 KiB split as `<name>~1`…`~99` by `splitModule`) and `db/assets/<name>.json`
(`{ref, mime}`, the mime by `assetMimeOfFile`; the bytes an upload `_blobs/<first 32 hex of sha256>.<ext>`, an SVG a
`data:` ref inside its document), each one line of JSON checked by `documentProblem`, plus a marker `{type: "motion"}`.
A shared video excerpt keeps its original time range as `excerpt` from `film.json`'s `previews`. A browser that
opens the film advertises Context in `sources/on`. This capability marker stays outside exports and history.
What an export makes again is left out without a word (`MADE_AGAIN`: the readmes, `index.html`, `transcript.txt`, `score.mid`, and
`fonts/`), and a computer's own files (dot files, `Thumbs.db`, `desktop.ini`); anything else is left out and named in
`notes` ("Left out N files of the source ZIP that a Motion film does not keep: …"). No title, a name whose ending
names no kind, text that is not UTF-8 or a document the store refuses is `invalid_argument`, a module too large even
in 99 parts `too_large`, a file that cannot be unpacked `bad_archive`, each naming the zip and the file; nothing is
written. The film's own `check` is left to judge its scenes and code, as for any import. The archive then goes the
usual way (`readArtifactArchive`, `unpackArtifactArchive`); the audit line adds `(a Motion film's source ZIP)`, and the
route's answer carries `notes` (the CLI prints them; Desktop's Import… notice does not). Tests:
`packages/daemon/test/motion-source-import.test.ts` and `e2e/motion-source-import.test.mjs` (a claude.ai-shaped ZIP
imported by the CLI, a malformed one refused, the film played in Chrome, and the round trip through the page's Export
(Code)).

## Harness API & agent-product integration

Agent apps integrate through the Harness API, JSON-RPC 2.0 over the WebSocket `/__harness` (subprotocol
`open-artifacts-harness`), over HTTP long polling, or over `open-artifacts harness --stdio`. The user-facing guide is
`docs/integrating.md`; the references are `docs/spec/harness-api.md`, `docs/spec/embed.md` and `docs/spec/profile.md`.

| Module (`packages/daemon/src/`) | Responsibility |
| --- | --- |
| `harness.ts` | The WebSocket and polling endpoints, `hello`, sessions, tool calls, `host.open`, `wake.deliver`, events. |
| `harness-features.ts` | The feature names `hello` lists and the protocol versions (`PROTOCOL_MIN`/`PROTOCOL_MAX`). Within a version, only additions. |
| `stdio-bridge.ts` | `harness --stdio`: JSON lines on stdin/stdout; starts the daemon, says `hello` with the token, reconnects and attaches sessions again. |
| `idle-wait.ts` | Idle sessions whose own background hook waits for messages (`session.idle`, `watch --rewake`), and whether a session listens that way (`listening`) |
| `harness-profiles.ts`, `hook-dialects.ts`, `hook-reply.ts`, `nudge.ts`, `session-starter.ts`, `session-open.ts` | Shipped (`packages/daemon/harnesses/*.json`), adapter-reported and person-added profiles; hook input/output formats and `Stop`-hook reply extraction; waking idle sessions; starting a session of an app by its profile's `start` command; opening an owner session or activating its app (`openSession`). |
| `orca-cli.ts`, `orca-open.ts`, `orca-wake.ts` | Orca's command line as the daemon runs it (where it is, its environment, its envelope, pane keys); agents' pages in Orca's browser; waking idle agents in Orca's terminals and chats by a line. |
| `harness-skill.ts` | `skill.get` and `commands.list`: the skill and the per-type commands rendered for a harness. The menu lists built-in types, other types, then templates with their `base`; a marketplace's template goes by its entry. |
| `harness-embed.ts`, `harness-view.ts` | Declared host origins and view tickets for top-level views; `view.open` (this daemon's own artifacts only, `localArtifactIdOf`; no session); `view.resume` (a view goes on with a new connection of its harness); `view.context` for the owner session. |
| `ownership.ts`, `release-guard.ts` | Which session owns an artifact (and when that moves); artifacts written in a format newer than the installed type's release are read-only (`formatVersion`, [artifact types](artifact-types.md#version-formatversion-and-entry-what-integrators-see)). |
| `runtime.ts`, `cli-runtime.ts`, `sea.ts` | Runtimes on this computer, update policy and checked updates, `open-artifacts runtime …` (`runtime pack` runs without a daemon, on the kit's `packRuntime`); the single executable's entry (`scripts/build-sea.mjs`). Updates always come from `@openartifactsai/cli`, also when the running runtime is the bridge `@open-artifact/cli` 0.23.0 (`REGISTRY_SCOPES`: an `.npmrc` registry for either scope, the new one first); a runtime registered by a 0.22 adapter is copied in as well. |
| `runtime-download.ts` | Downloading and installing one runtime version, with nothing of the daemon (Node built-ins, the kit's runtime folders, the protocol's error), exported as `@openartifactsai/daemon/runtime-download`: the machine policy (`machineOff`), the registry of npm's configuration (`npmRegistryUrl`: `$npm_config_*`, the user `.npmrc`, then the global npmrc `$NPM_CONFIG_GLOBALCONFIG` names), https only but for loopback, `fetchPackument`, the sha512 check, the tarball reader (plain files and folders only), and `installVersion` (a staging folder renamed into `<home>/runtime/<version>/`; the second of two installs at once drops its own). `runtime.ts` and the light launcher share it; the launcher always takes the whole package. |
| `runtime-delta.ts`, `runtime-content.ts`, `runtime-delta-build.ts` | An update by what changed. A version of `@openartifactsai/cli-delta` (`<to>-from.<from>`) holds `delta.json` (every file of the new version with its mode, size and sha256, and the old file it comes from) and `delta.bin` (zstd frames, each read with the old file as its dictionary). `planDelta` finds the smallest one from a version here, `installDelta` applies it to the first folder of that version whose files are the published ones, and `runtime.ts` takes the whole package when anything throws. `runtime-content.ts` defines the content digest (`openArtifacts.content`), once, for the scripts that publish it and the daemon that holds a delta against it: changing it ends the deltas of every daemon already installed. Files the carriers of a version have of their own (those at the package's root, the Shell's icons) always come whole (`shippedWhole`), so the folders of Desktop and of the agent plugins serve too. `runtime-delta-build.ts` makes deltas, for `scripts/build-deltas.mjs` and the tests; the daemon does not import it. |
| `light-launcher.ts` | The launcher of a light plugin, exported as `@openartifactsai/daemon/light-launcher` and bundled with each plugin's settings (`LightPlugin`: harness, credential patterns, the lines for its agent, its folder) into the skill's `scripts/open-artifacts.mjs` (`plugins/doubao/src/`, `plugins/minimax/src/`): it picks the highest runtime here at least the plugin's version, within the pin and the Harness API range, downloads exactly that version when there is none (never for `hook`, which then exits 0), runs it with the plugin's harness and `OPEN_ARTIFACTS_PLUGIN_DIR`, the credentials taken out, and answers `runtime-path`. |
| `plugin-off.ts` | What a plugin's commands answer in a session started with `OPEN_ARTIFACTS_PLUGIN=off`. |
| `minimax-package.ts` | The rules MiniMax Code loads a local plugin by, read from its code (`miniMaxPluginProblems`, `MINIMAX_LIMITS`): its limits (1024 files, 2048 entries, 16 MiB a file, 64 MiB in all; no links), portable ASCII paths, its manifest `.minimax-plugin/plugin.json` and no root `plugin.json`, the MCP file's schema, the hooks (known events, `type: "command"`, an integer timeout of 1 to 10 seconds, no `args`/`shell`/`if`/`async`) and each skill's front matter; `MINIMAX_HOOK_VARIABLES`, the variables its hooks get. The build checks `dist/plugins/minimax/` and the skill's `vendor/agent-plugins/minimax/` with it. |
| `doubao-package.ts` | The Doubao Work plugin as the ZIP a person uploads directly (`open-artifacts-doubao.zip` on GitHub Releases, without a wrapper folder): the light skill's SKILL.md (`doubaoSkillFile`: the body rendered for harness `doubao` with the command line `node "<skill>/scripts/open-artifacts.mjs"`, a section on the launcher, front matter of `name`, a `description` of at most 300 characters and `metadata` with `generated-by`), the checks of Doubao Work's rules (`doubaoZipProblems`) and the ZIP itself (`writeDoubaoZip`, the same bytes for the same folder). |
| `doctor.ts`, `doctor-checks.ts`, `doctor-location.ts`, `doctor-sync.ts`, `doctor-remote.ts`, `doctor-conformance.ts` | `open-artifacts doctor`: setup checks (including `node-children`, how type servers run), where artifacts go (`home-workspace`, `artifacts-location`, `project-settings`, `settings-projects`, for `--workspace` or the current folder), what the syncs of local copies came to (`local-copies`), remote-type probes, and with `--session` the conformance run of a running app. |
| `local-proxy.ts` | The type servers' names on the daemon's own port: `<label>.type.localhost` and `<id>.frame.localhost` on any port, from this computer only, before the daemon's other routes. A static type's page is served by the daemon (`staticEntry`); any other goes to the type's server, and only to a managed server whose ready line said `localNames` (`Servers.byLabel`, `Servers.named`, which starts one stopped when idle). Requests stream, a WebSocket is joined after the server's 101, hop-by-hop headers are dropped; `proxiedTarget` refuses the daemon's `/__open-artifacts` routes (raw, decoded, resolved), `//`, backslashes and control characters. `Servers.addressByName` gives such a server's pages `http://<label>.type.localhost:<daemon port>`, and `retargetLocalName` moves the browser-facing answers (`ShellBoot.page`, `open`, `preview`) to the port the request came in on, so a forward to another port works; an agent's `page_url` keeps the daemon's. `typeHostLabel` (`@openartifactsai/protocol/local-names`) is a type id when it is a DNS label, else `t-` and a hash. `OPEN_ARTIFACTS_EDITOR_ADDRESSES=ports` gives the servers' own ports instead. A type server's and the SDK's `/__open-artifacts` routes answer only a literal loopback Host. |
| `servers.ts`, `node-children.ts` | Type servers: start, ready, restart on a type change, idle stop. A server whose command is `node` runs as a child process (the daemon's executable with `ELECTRON_RUN_AS_NODE=1`) or, when the daemon runs inside an Electron process (`process.type` set, as in a utility process, which an app with the `RunAsNode` fuse off uses), in a worker thread of the daemon; decided from how the daemon runs, nothing is started to find out. `OPEN_ARTIFACTS_NODE_CHILDREN=process\|threads` forces one; the choice is in `/__open-artifacts/health` as `nodeChildren`. |

The kit (`packages/harness-kit/src/`) mirrors this from the app side: `harness.ts` (`createHarness`), `client.ts`
(the JSON-RPC client), `runtimes.ts` (which runtime to start), `runtime-copy.ts` (copies in `<home>/runtime/<version>/`:
the daemon's of the newest runtime a host registered, and `ensureDaemon`'s of an own runtime marked `copy`, one a
package manager replaces in place, which then starts from its copy; `pruneShared` in the daemon's `runtime.ts` removes the
old ones: three stay in a shared home, one app's own keeps the version that runs), `runtime-pack.ts` (`packRuntime`:
a runtime folder with some of the built-in types, below), `daemon.ts` (`ensureDaemon`; a host's `daemon.spawn` starts
the process itself, as an Electron app does with `utilityProcess.fork`), `host.ts` (`host.json`: `declareHost`, `servesHost`), `templates.ts` (`Harness.templates`, over the Library API), `skill.ts`, `context.ts`, `legacy.ts` (the names before 0.23), `embed/` and `testing.ts`.
A runtime made by `packRuntime` (`open-artifacts runtime pack`) lists its types in `vendor/runtime.json`; without that
list a runtime has all of them. The rules that follow from it: `runtimeInfo().types` and `coversTypes` in `runtimes.ts`
decide which runtime starts and whether a running daemon (`types` in `daemon.json`) will do, so one with fewer types than
the caller's is replaced and one with more is kept; `runtimeFolderName` names the copy `<version>+types.<hash>`; the
daemon's `builtin-types.ts` (`packagedTypes`) and `embedding-host.ts` (`builtinsHere`, `refusalHere`) treat a type that is
not there like one `host.json` does not offer, with a reason of its own; `packagedNotes` refuses to start such a runtime
in the shared home, and `RuntimeManager` neither records nor adopts it there.
A runtime folder built here also answers to its names before the rename (`LEGACY_RUNTIME` in `runtimes.ts`; the folder's
`scripts/open-artifact.mjs`, `vendor/open-artifact.mjs` and `openArtifact.protocols`, see
`docs/references/build-test-release.md`), so the kit and daemon of 0.22 inside plugins installed then find, copy and
start it; this kit reads either entry and either field, and keeps the old runtime variables out of a started daemon.
Shell-side, `packages/shell/src/shell/bridge.ts`, `view-channel.ts` and `lib/host-origins.ts` speak the host messages
of `packages/protocol/src/shell.ts`. `bridge.ts` relays the page's `saved` and `leaveLosesWork` to the host as `saved`
(deduplicated, `null` while a page loads); `caps.switcher` (`offersSwitch` in `shell/model.ts`) drops the title menu's
Switch artifact. `caps.home` (`barSlots` in `shell/bar.ts`, ignored with `caps.toolbar`) puts a home button before the
title, which sends `close` as Close does (`closeShell`), and leaves Close out. `caps.browser` (`offersBrowser` in
`shell/model.ts`) puts Open in browser in the title menu in place of Open in new tab; `openInBrowser` in `bridge.ts`
sends `open_browser` with `browserAddress` (the Shell's address at the last `place`, else its own fragment, without
`oa_view`), which `toHostMessage` passes to an undeclared host too.

Names from before the rename are kept in `packages/protocol/src/legacy-wire.ts` (browser storage keys also in
`packages/runtime/src/legacy-storage.ts` and `packages/shell/src/lib/legacy-storage.ts`): the subprotocol
`open-artifact-harness`, `/api/open-artifact.*` and `/__open-artifact/*`, `X-Open-Artifact-*` headers, the
`openArtifact` marker and envelope key, `open-artifact.*` reserved actions, `open-artifact://`, `/_/openartifact:*`,
`window.openArtifact` and `window.openartifact`, the `OPEN_ARTIFACT_*` variables a type server reads, and the manifest's
`openArtifact` fields. What comes in under an older name is rewritten to the new one where it enters (`adoptLegacyRequest`
in the daemon's, hosts' and type servers' request handlers; `adoptLegacyEnvelope` for messages; `adoptLegacyManifest`).
Toward a peer that may be older, messages carry both keys (`withLegacyEnvelope`), HTTP asks the new path and, on a 404,
the older one, remembered per peer (`fetchCurrentOrLegacy`), and an adapter that asked only for the older subprotocol, or
attached at the older poll path, gets wakes whose `source.kind` is `open-artifact.event` (`wakeForPeer` in
`harness.ts`); a socket by the older subprotocol is also sent `open-artifacts://` links as `open-artifact://`
(`linksForPeer`, in its `send`). The kit's `readDaemon`, `daemonHealth` and `api` find and call a 0.22 daemon still
running at its older paths (`daemonFetch` in `packages/harness-kit/src/daemon.ts`), so it is replaced like any older
daemon; the doctor's remote probes retry a remote type server's older paths too.

What the Shell's bar shows is one model, `barSlots` in `packages/shell/src/shell/bar.ts`, from the boot, the role
(`roleOf`) and the host (`caps.toolbar`, `caps.home`): the local owner, a type server's own Shell and its guests, a cloud site's
roles, and the snapshot view. A page that mounts the Shell's `App` itself to show a read-only snapshot to anyone with a
link sets `ShellBoot.snapshot` (the home link, when it was updated) and calls `setSnapshotActions` (`shell/snapshot.ts`:
the main action, whose state machine is `nextRunState`, and the rows of the menu the title opens, cleaned by
`menuRows`; the bar's title is `'snapshot-menu'` when there is an updated time or a row). The store keeps such a boot as a viewer's
with no daemon behind it (`bootAsKept`: `typeServer: { role: 'viewer' }`), and `App` leaves out the Ask pane and the
usage notice. See [embedding](../integrating/embedding.md#a-read-only-snapshot-for-anyone-with-a-link). A page that mounts it for a type server's
boot may keep the artifact's title and thumbnail itself (`setDetailsHost`, `shell/details-host.ts`): `detailsRights`
then gives the Share panel's Settings page what that page keeps, and `saveDetails` saves through it instead of the Library. A doc keeps
its title in its own data, so `saveDetails` renames it through the page (`renameInPage` in `bridge.ts`): a
`chrome_cmd rename` with a `request`, answered by `chrome_rename` (`done`, `refused` or `failed`; the page then shows
no toast of its own). A page that does not answer within `RENAME_TIMEOUT_MS` (15 s) has saved it when the title it
reports by then is the new one. A standalone type server also asks a board or a film to save its own title.

For the eight editors, a Library rename uses the type server's private `POST /__open-artifacts/rename`.
It updates the title in the live store, including for a document whose lock must be checked while writing.
`ArtifactTitles` in the daemon serializes these changes and can finish an interrupted library write on restart.
A published artifact uses `link.rename` on its site. The site's catalog reserves the change against its title
version while the room writes the file. A page or custom type keeps a library name with the content title it
replaced, so observing that title again on a save leaves the manual name alone.

Between the Shell and its framed page, `bridge.ts` speaks the chrome messages of the same file (`chrome_hello`,
`chrome_report`, `chrome_cmd`). The Shell covers the frame while its document loads and lifts the cover on the page's
first report, on `load` for a static page, or `FRAME_READY_FALLBACK_MS` after `load`. A static page never reports, so
a document it navigates to shows at once, with no cover. A page that reports `ready: false` keeps the cover until it
reports otherwise, for at most `CHROME_READY_TIMEOUT_MS`; once the page has been shown, `ready: false` is ignored until
the frame loads another document. When the Shell itself reloads the frame (Refresh, or files changed under a static
page), reports that come before the next `load` are the old document's and are ignored: the new one answers that
`load`'s `chrome_hello`. `saved: 'saving'` covers edits waiting
out a write debounce (the Shell shows it after `SAVING_SHOWN_AFTER_MS`); `unsaved` means a save failed. The runtime's
`shellArtifactId()` (also `ShellConnection.artifactId`) reads the artifact id the Shell puts on the page address: on a
cloud host the page path carries a page token that changes on every load, so per-artifact memory in the page's browser
storage is keyed by that id (the whiteboard keeps its camera, saved copy, load marker and agent status this way). A page that keeps its notices
in a corner column reports `toastPlace` (the column's foot, from the frame's top and end edges); the Shell's own toasts
then stack down from there (`frame-toasts.ts`), and go back to the Shell's corner while the page reports none or is
hidden under a Shell dialog, the Share panel included.
