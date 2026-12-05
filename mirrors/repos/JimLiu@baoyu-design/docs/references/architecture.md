# Architecture reference

Load this reference when working across packages, daemon/Shell communication, MCP tools, hooks, hosting, or WASM crates.

## High-level data flow

```text
Agent app (Claude Code, Codex, Cursor, Copilot, Antigravity, Grok Build, ZCode, Devin, DSH, Pi, OMP, ChatGPT, or CLI; Orca's plugin for the agents in its terminals)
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

### Core platform

| Package | Responsibility |
| --- | --- |
| `packages/protocol` | Shared TypeScript types, tool schemas (`Artifact`, `ArtifactData`, `ArtifactComments`), error codes, and Shell/page/daemon contracts. |
| `packages/daemon` | Local daemon: type registry, artifact library, tool handlers (`src/tools.ts`), MCP server (`src/mcp.ts`), MCP Apps (`src/mcp-app.ts`), Harness API, wake/nudge routing, remote link client. |
| `packages/shell` | Global frame around every artifact (title bar, Share/Export panels, comments/history triggers, "Send to agent") and the local home library page. |
| `packages/runtime` | `window.openartifacts` capability API exposed to editor pages (files, uploads, user session, agent channel, presence, downloads, history). |
| `packages/type-server` | Local per-type HTTP/WebSocket server and `cli.mjs` entrypoint copied into `artifact-types/<type>/scripts/`. |
| `packages/server-sdk` | Shared server primitives and frame-host support used by `type-server` and hosts; `./zip` (`src/zip.ts`) is the one zip reader and writer (archives, type packages, imports: `checkZip`, `unpackZip`, `zipBytes`, `archiveEntries`), which the daemon uses too; `./chrome` (`src/chrome.ts`) reaches and ends a headless Chrome (the snapshot camera, doc PDFs, Motion stills). |
| `packages/live-store` | Real-time JSON document sync store shared by `whiteboard`, `data`, and `motion`. |
| `packages/harness-kit` | The SDK an agent app builds its adapter on: `createHarness` (connect, start the newest compatible runtime, reconnect, sessions, tools, wakes, pages, `runtime.status()`/`runtime.update()`), `./embed` (Shell embedding in a renderer, no Node), `./testing` (a fake daemon that lists the real daemon's features). See `packages/harness-kit/README.md`. |
| `packages/library-page` | The Open Artifacts library page (list, filters, new, rename/pin/delete, update panel, release notes) as a React component a host mounts. Hosts give it their routes and app through interfaces (`PageApi`, `PageHost`, `PageEnv`), map its `--oa-page-*` tokens, and set `theme`/`platform` on its root. `./library` is the DOM-free half (route shapes, changelog parsing). Private, bundled into the DSH plugin's `lib/client.js`, into Open Artifacts Desktop's window page (its home tab, with `searchButton`/`createButton` off and `tileGroups` for the blank and agent groups), and into the daemon's library page (`packages/shell/src/home/library/`, served at `/_open-artifacts/home/library/`, which MCP Apps views such as Antigravity's sidebar frame). See `packages/library-page/README.md`. |
| `packages/model-gateway` | The model gateway behind the page capability `sample` and the editor runtime's `sample`: the key-source providers (`models.json`), the command-line sources (`cliSources()`, a profile's `generate`), the round loop with page tools (sent as tools, or described in text), the framing around the page's prompt, the limits and the answer cache. The daemon runs it; on a site the Shell runs its browser-safe pieces with the viewer's key. Private; `./testing` holds fake providers. |

### Artifact type packages

| Type | Packages |
| --- | --- |
| Slides | `packages/slides-core`, `packages/slides-editor` |
| Design | `packages/design-core`, `packages/design-editor`, `packages/dc` (`.dc.html` format & `support.js` runtime) |
| Design System | `packages/design-system-core`, `packages/design-system-editor` |
| Whiteboard | `packages/whiteboard-core`, `packages/whiteboard-editor` |
| Sheets | `packages/sheets-core`, `packages/sheets-editor` |
| Data | `packages/data-core`, `packages/data-editor` |
| Docs | `packages/docs-core`, `packages/docs-editor` |
| Motion | `packages/motion-core`, `packages/motion-stage`, `packages/motion-audio`, `packages/motion-export`, `packages/motion-editor` |

### Shared UI, canvas, export & WASM

| Package / Crate | Responsibility |
| --- | --- |
| `packages/ui` | Shared UI primitives (Base UI + Tailwind CSS), the browser-style `TabStrip` among them; `theme.css` holds the tokens alone for an app that builds only the utilities it uses. |
| `packages/editor-kit` | Shared editor controllers & React views (comments, version history, presence, find, merge, Shell bridge). See `packages/editor-kit/README.md`. |
| `packages/export-kit` | Browser-side export helpers shared by the Slides, Design, Whiteboard and Data editors: DOM capture to pictures and SVG, a rendered document's pages as pictures, measuring and paginating a long document for a PDF, its text layer, font embedding. |
| `packages/canvas-engine` | Shared WebGL2 infinite canvas rendering engine. |
| `crates/open-artifacts-canvas` → `packages/wasm-canvas` | Rust/WASM canvas engine core. |
| `crates/open-artifacts-export` → `packages/wasm-export` | Rust/WASM binary exporters (e.g., PPTX/XLSX/PDF helpers). |
| `crates/open-artifacts-wb-geom` → `packages/wasm-wb-geom` | Rust/WASM whiteboard geometry & routing. |
| `crates/open-artifacts-data-rules` → `packages/wasm-data-rules` | Rust/WASM data filter & parameter validation rules. |
| `crates/open-artifacts-sheets` → `packages/wasm-sheets` | Rust/WASM spreadsheet formula parser & calculation engine. |
| `crates/open-artifacts-motion` → `packages/wasm-motion` | Rust/WASM motion encoding (GIF/MOV) and flash-safety analysis. |

### Self-hosting & plugins

| Path | Responsibility |
| --- | --- |
| `packages/host` | Node.js self-hosted site server (`packages/host/README.md`). |
| `packages/host-cloudflare` | Cloudflare Workers + D1 + Durable Objects site (`deploy/cloudflare/README.md`). |
| `packages/host-plugin` | Plugin contract for custom auth, permissions, policy rules, webhooks, and invite emails (`packages/host-plugin/README.md`). |
| `plugins/` | Per-agent-app bundles (MCP stdio bridge, hooks, monitors/extensions, skill), and `orca/`, an Orca app plugin (a trusted worker on `harness-kit` that attaches the agents in Orca's terminals, opens pages in Orca's browser and starts an idle agent's turn by typing one fixed line; a components panel). See `plugins/README.md`. |
| `examples/` | Runnable agent-app integrations (`harness-node`, `harness-electron`, `harness-stdio`) and host plugins. See `examples/README.md`. |

### Desktop app

`apps/desktop/` is Open Artifacts Desktop, an Electron app with no agent: a sidebar, a tab bar, the library page as
its home tab, one view per artifact tab, a service panel, runtime updates, a settings dialog and a servers switcher.
It is a Harness API host like the examples, built on `@openartifactsai/harness-kit`:

- **Source development**: root `npm run desktop` (`scripts/dev-desktop.mjs`) builds the local runtime/skill and app
  before every launch. `apps/desktop/vite.config.ts` serves `renderer/dev.html` on loopback for React Fast Refresh and
  CSS hot updates, using Desktop's React for shared components too. Only unpackaged apps accept
  `OA_DESKTOP_RENDERER_URL`, restricted to `http://127.0.0.1:<port>/dev.html`; IPC accepts only that exact main-frame
  page. Packaged apps always load the built file with its production CSP. The runner watches authored inputs, ignores
  generated output, serializes rebuilds, and asks Electron to quit over process IPC through the unsaved-work guard.
  Runtime rebuilds stop the profile's daemon before replacing its carried files; an explicit `daemon.bin` and bundled
  update policy plus the development profile's version pin keep the run on this checkout. The gitignored `.desktop-dev/` profile and port 4890 are defaults
  (a guarded profile also gives its daemon `OPEN_ARTIFACTS_HOME_WORKSPACE=<home>-workspace`, `profile.workspace`, so
  its artifacts never land in the person's `~/OpenArtifacts`);
  the launcher owns its profile through a lock and cleans up Vite and its development daemon on exit.
- **Runtime**: it carries the built `skills/open-artifacts` as `resources/runtime` (`apps/desktop/scripts/build-runtime.ts`)
  and registers it with the kit (`runtime: { dir, version, update: 'prompt' }`); the kit starts the daemon with the
  app's executable and `ELECTRON_RUN_AS_NODE=1`, detached, so no Node.js is installed and the daemon outlives the app.
  Under Electron the daemon runs type servers as processes (`nodeChildren` mode `process`, reason `electron`).
- **Connection**: `createHarness({ harness: 'open-artifacts-desktop', embed: { mode: 'view', remote: 'deny' } })`, no
  session and no wake. Each tab asks `harness.view(url)` for a one-time view ticket and loads the Shell's `/a/<id>` in a
  sandboxed `WebContentsView` (no Node, no preload, its own partition); host messages go through the daemon
  (`embedArtifact` with a transport over `shellCommand` and the `shell` events). The token stays in the main process.
- **Navigation**: a view shows only the daemon's origin and the origins `embed.origins` lists (refreshed on
  `embed/origins`); another artifact's `/a/<id>` (Duplicate, Copy as) opens a tab, `/` goes to the first tab, the web
  goes to the system browser (`external.ts`: only http(s), the userinfo dropped), new windows are denied; subframes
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
  are `harness.runtime.status()`/`update()`; Check, the "check for updates" setting (`runtime policy prompt|bundled`)
  and `doctor` run the carried runtime's command line with the app's executable as Node. Every one runs in the main
  process; the page is sent display data picked field by field, never the token. The library's update offer is the
  shared `UpdatePanel` (`PageUpdates.restart` opens the service panel's restart question).
- **Window page**: `apps/desktop/renderer/` is a React app (bundled by `apps/desktop/build.ts` into
  `out/renderer/`, with `PAGE_CSS` and `UPDATE_CSS` written to `page.css`, and the Tailwind utilities of the
  `packages/ui` components it uses, the tab bar's `TabStrip` and its menus, compiled with no reset from
  `renderer/src/ui.css` into `ui.css`) that draws the sidebar, the tab bar, the
  new dialog, the service panel, the settings dialog and the
  shared `ArtifactsPage` of `packages/library-page`. It talks to the main process only through the preload bridge
  (`window.desktop`); every `ipcMain` handler checks the sender is the window's own page. The page's `PageApi` calls
  go to the main process, which calls the Library API with the daemon's token (`apps/desktop/src/library.ts`, which
  checks ids, the fields of an update, and type ids) and forwards the kit's library events. A new artifact of a
  `BUILTIN_START.blank` type is created with `blank: true` (its editor opens); one of an agent type is created empty
  (the Shell's hand-over prompt). Thumbnails: the main process loads the type's preview page in a hidden offscreen
  window with its own partition and no permissions, takes the `captureRecipe` area as a JPEG, and the page saves it
  at its version; the page shows them through the `oa-thumbnail:` scheme, which the main process answers from the
  daemon. `<userData>/settings.json` keeps the sidebar's fold state, the look (`theme`: system/light/dark), the
  language (`locale`: system/en/zh-CN) and the folder for new artifacts (`artifactsFolder`), set over IPC
  (`desktop:setting`; a folder through the system's dialog). The look is `nativeTheme.themeSource`, so
  `prefers-color-scheme` switches at once in the app's page, every Shell page and every editor frame (the Shell's
  `host_hello.theme` follows `nativeTheme`). The language is Chromium's `--lang`, set before `ready`, so
  `navigator.language` (which the Shell and the editors read) is that language; a changed one takes effect when the
  app is opened again (`restartNeeded`). Sheets' own View-menu theme still comes before the app's look.
- **Menu bar** (`apps/desktop/src/menu.ts`): the macOS application menu, built from a template of named commands
  (New by type, Open Folder… as `artifacts.add`, Import… as `artifacts.import`, Show in Finder, Move To…, Close Tab,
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
- **Servers** (`apps/desktop/src/servers.ts`, `renderer/src/ServerSwitcher.tsx`): the switcher in the home tab's
  heading (and in Settings, Service and updates) shows the daemon's `remotes` (name, address, account, reachable) and
  `cloud` settings; the app keeps no copy. Adding one is `remotes.add` with `browse: false`, then `remotes.add.wait`
  in a loop (the code and the site's approval page shown in the app, Cancel as `remotes.add.cancel`); an `http://`
  address is asked about first and sent with `insecureHttp`. Choosing one sets only `cloud.settings {default}`; the
  automatic-publishing switch is `cloud.settings {publish: 'auto'|'manual'}`, asked about once when a server first
  becomes the default (`autoPublishAsked` in the app's settings). "This Mac" is a state, not a choice: automatic publishing off, whatever the default (the button shows it then, the
  default's name when publishing is automatic). Removing
  is `remotes.remove` (asked first; `force` offered on a conflict). There is no daemon event for these, so the main
  process reads `remotes` every 3 s while connected (and when the panel opens or a site's page fails): changes made on
  the command line show within that. A published artifact's `/a/<id>` (the daemon's redirect to its site) and a
  site's home page open in a view of a partition of their own (`persist:open-artifacts-servers`: no preload, no daemon
  channel, never the token; only the `remotes` origins at the top level, the rest to the system browser); such a tab
  has no saved state or place and closes without asking. When the site cannot be reached, the same tab loads the
  local working copy (editable). An open local tab of an artifact that just got published (nothing unsaved) is loaded
  again so it shows the site's page.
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
notarizes and staples the DMG. `macos-ci-keychain.ts` isolates signing/notary secrets in a temporary keychain with a
real private-key signing probe and explicit cleanup. Desktop and runtime versions agree. `desktop-macos.yml` builds
on native macOS arm64 and tests the signed package; its publisher (`scripts/release.ts`) validates tag/source/signer
and hashes and uploads only public ZIP/DMG/checksums/report/update feed (plus the 0.19.x apps' ZIP and feed) to an
independent `desktop-v*` GitHub Release,
preserving existing assets and npm's Latest release. `src/app-update.ts` owns desktop update state and scheduling;
`app-update-feed.ts` validates stable desktop releases and the static Squirrel JSON feed shared with the publisher.
`app-update-electron.ts` uses Chromium networking for GitHub discovery; `app-update-download.ts` streams the ZIP with
real byte progress, verifies size/SHA-256, and hands it through a capability-protected loopback server to Electron's
native updater for integrity/code-signature verification and installation. `desktop.updates` exposes checked,
data-only IPC to Settings and the update window. A button to the right of Settings in the sidebar footer appears only
with an update; clicking starts a download and shows progress. Checks default on (15 seconds after launch, then every
6 hours), downloads default off; the
app's own preferences are independent of runtime policy. Explicit installation passes through the unsaved-work quit
guard; staged updates also install on normal quit. Development, ad hoc and test builds never update. Locally installed
artifact apps keep their ad hoc outer signatures. See `apps/desktop/RELEASING.md` and `RELEASING.zh-CN.md`.

### Website

The public website (open-artifacts.ai) is maintained outside this repository and is deployed separately after a
release. Its documentation pages are rendered from `docs/` (EN and zh-CN), so a relative link in a doc has to point
at a file that exists in this repository.

## Agent tools & wake loop

- **Tools** (defined in `packages/protocol/src/tools.ts`, implemented in `packages/daemon/src/tools.ts`):
  - `Artifact`: `quickstart`, `list`, `publish`, `read`, `open`, `call`, `adopt`, `delete`, `share`.
  - `ArtifactData`: `get`, `list`, `query`, `set`, `update`, `delete`, `str_replace`, `batch`.
  - `ArtifactComments`: `read`, `reply`, `resolve`, `reopen`, `wait`. The daemon and remote MCP resolve a thread ID against the full list before checking its delivery state or previous reply. Writes use the resulting full ID.
  - `ShowArtifact` (`packages/daemon/src/mcp-app.ts`): exposed only to MCP clients declaring the `io.modelcontextprotocol/ui` extension. Its `_meta["com.google.antigravity/ui"].entrypoints` registers `aux_pane` and `global` (left sidebar) entrypoints titled **Open Artifacts**; calling `ShowArtifact` with `{}` (no `url`) returns the daemon's library page (`http://127.0.0.1:<port>/_open-artifacts/home/library/`, `LIBRARY_PATH`; the home page `/` when a build has none), which the view frames full-bleed. That page (`packages/shell/src/home/library/`) is `@openartifactsai/library-page` over the daemon's same-origin Library API, speaking the home page's host protocol: it says `home_hello`, the view answers `host_hello` (`caps.artifacts`, its theme) to the frame's origin, and a card or a type tile (which makes an untitled artifact through `artifacts.create`, blank when the type's editor starts blank) sends `open_artifact`; the view takes it only from the library's origin and a valid id, frames that artifact's Shell, and shows a **Library** button back. The page can also go elsewhere by itself (the Shell's Switch artifact, All artifacts or close button set `location.href`), so the view follows what its frame says without loading it again: a `shell_hello` from the daemon's origin for another artifact (`art_…` id) puts that artifact in the bar, Open in browser and Send comments, and a `home_hello` while an artifact shows takes the view back to its library (for a card in the conversation, which had none, the home page it reached becomes its library). The view keeps the address its frame is at, not the iframe's `src`, so reopening an artifact after such a move loads it. Its view frames the Shell or library page from the daemon's loopback origin (`_meta.ui.csp.frameDomains`) and declares `_meta["openai/ui"].permissions.loopbackNetwork` (`localNetwork` for a private-network origin), so a host that keeps apps on a public origin may let the frame past Chromium's Local Network Access. Codex keeps only https frame domains in a card's CSP, so it refuses the page; the view hears the refusal (`securitypolicyviolation`) and shows a notice with Open in browser and the address to copy at once. It takes the Shell's `shell_hello` (or the library's `home_hello`) as the sign the page showed; when none comes in time, the notice adds Retry. When `ui/open-link` fails or gets no answer, the notice points to the address.
- **CLI parity**: `skills/open-artifacts/scripts/open-artifacts.mjs` invokes the exact same daemon tool handlers over local HTTP (`artifact`, `data`, `comments`, `open`, `wait`, `mcp`, `hook`). `open-artifacts --version` / `-v` prints the runtime's version.
- **Wake routing**: When a user clicks **Send to agent** in the Shell, comments go to the session that owns the artifact: live to a connected Harness API adapter of its harness (`wake.deliver`), else into the daemon inbox (an adapter's `held` answer also lands there, without the profile's nudge: the app starts the turn itself), delivered via app-specific hooks (`packages/daemon/harnesses/<name>.json`), background monitors/extensions (`open-artifacts watch`, which exits once its parent, or past any shells the first ancestor that is not one, is gone: `lifeline.ts`), the `messages` array in tool responses, or `ArtifactComments {action: "wait"}`. `session.attach` takes the inbox; what an adapter took on a re-attach and could not hand on comes back with `inbox.return` (`Inbox.giveBack`: an open wait takes it, else it waits again ahead of newer messages). Taking an inbox (`Inbox.take`, or an open wait taking a message as it comes) and putting messages back report it through `Inbox`'s `taken`/`returned` options, and `WakeRouter.deliverWaiting` sends `taken` itself once what waited went live (an `artifacts.assign`); the daemon then broadcasts `wake/state` with `via: "taken"` (or `"inbox"`) per artifact that key owns, and the Shell's Ask pane marks what it sent delivered (`takenSent`).
- **Request ledger** (`packages/daemon/src/requests.ts`): where each request and comment thread a page sent stands, by its id (`waiting`, `taken`, `drafted`, `done`, `stopped`, `failed`), a file per artifact under `requests/`. It is the one place that state is kept: `Inbox`'s `queued`/`taken`/`returned` options, the router's live delivery and the hub's `turnEnded`/`pollTook` tell it, and nothing else works the state out. Pages read it by id (`TypeApiPresence.requests` → `AgentStatus.requests`; `request/state` on the event stream and `ArtifactView.requests` for the Shell). What waits for an artifact follows its owner (`WakeRouter.follow`: a message that comes to wait in an inbox whose session no longer owns the artifact moves on). `packages/daemon/test/request-ledger.model.test.ts` plays seeded random sequences of sends, attaches, polls, hooks, give-backs and owner changes against a real daemon and checks after every step that each request is in exactly one place and that the ledger agrees with the inboxes. On a site the catalog's `request_states` table is the same record (`Catalog.requestsOf`), written with the outbox row; the owner's daemon reports changes over `link.requests` (`LinkHub.requestState`), and both hosts give it in `typeApi.presence`. See [wake.md](../integrating/wake.md#where-each-request-stands).

- **What the person typed and selected** (`wake.request.parts`; `normalizeUserText`, `normalizeSelectionSnapshot` and
  `withRequestParts` in `packages/protocol/src/wake.ts`): an editor's `agent.send` may add `userText` (its words) and
  `selectionSnapshot` (the selection at Send, built with `selectionSnapshotOf` in `packages/editor-kit/src/agent.ts`).
  The type server's `normalizeRequest` keeps `userText` only when the request's `text`, after `trimStart`, starts with
  it, and clamps the snapshot (4096 bytes; `text` dropped first, then items). The daemon's `queuePageWake` (the
  `type.wake` route and Link's `wake`) drops `userText` for a type that is not trusted or is remote, and keeps the
  snapshot; `WakeRouter.ask` (the Shell's Ask pane) and the hosted Ask set `userText` to the request's text.
  `wakeMessage` copies both onto `source.requests[]`; the agent's `text` is the same as without them. Design, Slides,
  Design System, Whiteboard, Data and Sheets send them. Docs sends them with a comment: `CommentsCapability.sendToAgent`
  takes `userText` and `selectionSnapshot` (`POST _api/comments/send`; built in
  `packages/docs-editor/src/comments/send-parts.ts`), `DbHost.sendThread` keeps the words only when `threadUserText`
  finds them in the thread's newest message (the sender's, perhaps after an `@agent` mention), and
  `threadRequestText` then starts the request's `text` with them. The page's broker (`packages/runtime/src/broker.ts`)
  passes both on to the Shell, which hands them to the type server as they are. Docs addresses a checked reply
  to the agent before saving it, so the live send and offline replay both use this path.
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
- **Pages and connectors** (`packages/daemon/src/page-mcp.ts`, `PageMcpService`): one `ConnectorsHost`
  (`packages/server-sdk/src/connectors/`) for the computer, over `<home>/connectors.json`. Type servers reach it through
  the Type API (`mcp.tools`, `mcp.call`; `DaemonConnectors` in `connectors/daemon-connectors.ts` forwards `_api/mcp/*`,
  and a daemon without the routes, `not_found`, hands the server its own host from then on), so Data's connectors run
  once. A page's `use("mcp")` (declared `capabilities.mcp.servers: [{ server, tools }]`, checked by
  `mcpDeclarationProblem` at publish, which also notes declared connectors this computer lacks) is a thin module in the
  page (`frame/client/mcp.ts`) over a lazy inner-shell script (`frame/client/mcp-shell.ts`: the cache, sharing of
  identical read-only calls under way, watches with at least 30 s between polls, paused while hidden, 64 per view).
  The inner shell asks frame-host's `/api/frame/mcp/{call,tools,describe,state}` (`frame/mcp-relay.ts`: shape,
  declaration, broker generation, snapshot views), which relays to the Type API `mcp.page.call` (NDJSON of
  `McpStreamEvent`: `wait`, `ask`, `done`, `error`), `mcp.page.tools`, `mcp.page.describe` and `mcp.page.state`. The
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
  (a refused one leaves no record, and no folder that holds only its marker), and so does `artifacts.blank { id }`, the
  Shell's **Start blank** on an empty artifact (its owner stays as it was). `artifacts.open`, `artifacts.preview` and
  `Artifact open` open the page without looking at `empty`, so they write the starting files too. `BUILTIN_START`
  (`packages/protocol/src/library.ts`) is the one list of which built-ins the home page's **New** starts blank
  (`docs`, `sheets`, `whiteboard`, `slides`, `design-system`) and which it makes as before for an agent (`design`, `data`,
  `motion`, `page`; a Page is never empty); the home page (`createGroupOf` in `packages/shell/src/home/model.ts`) and the Shell's
  `EmptyArtifact` read it, and types people make keep their own group. `artifacts.add { folder }` adds an artifact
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
  an app, the latest first). For a recent one the nudge command is run and awaited first, with `handOverPrompt` as its
  text (`takeOverPrompt` for an empty artifact, else adopt and read it first); only when it succeeds is the session
  made the owner and `handOff` run, so what waited is in its inbox for the turn that was started; a failed command
  answers 502 `unavailable` and changes nothing. It refuses an artifact that has an owner (`conflict`) unless the
  request says `move: true` (the person picked another session in the Ask pane): the owner changes, and the store's
  `owner` event has `WakeRouter.ownerChanged` move what still waited with the session it leaves; picking the session
  that has it changes nothing. It refuses a session that is neither live nor recent (`not_found`),
  and is the person's only: `originRefusal` (the check `types.*` routes use) and any `X-Open-Artifacts-Agent` header
  answer 403 `not_granted`; it logs an `audit:` line. The Shell offers the hand-over in one picker (`HandOver.tsx`: `HandOverPicker`, with
  `handOverChoices` in `shell/model.ts`, which reads `harnesses`): the live sessions (`artifacts.assign`), then the
  connected apps whose adapter says `caps.sessions.start` and the apps `harnesses` lists in `starters` (`artifacts.start`, one entry per app), then the `recent` sessions (`recentSessions` in `shell/model.ts`: named by the app, then the session's title, else its folder, else the start of its id, with when it was last seen; `artifacts.assign`), under a heading each when more than one kind is offered; the picker starts on the first live session, else the first app, else the latest recent session. It names the
  connected agent apps that offer neither (an adapter with `caps.tools` and no live session), for the prompt to be
  pasted there. For an app whose adapter also says `caps.sessions.models`, the picker reads `harnesses.models`
  once the app is picked and adds a model picker and, for a model with efforts, an effort picker (`modelPick` and
  `modelGroups` in `shell/model.ts`: the person's last choice for that app, kept in `localStorage` under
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
  (`nudgeProgram`) and its environment can be made (`commandEnv`: with an `envFile`, a live file, so the app runs). A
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
  (`agentapi new-conversation`; models from the language server's `GetAvailableModels`, else `flash_lite`, `flash`,
  `pro`). `appHome` in `nudge.ts` is the folder `~/`
  stands for in a profile's `nudge` and `start`: `OPEN_ARTIFACTS_APP_HOME`, else the person's home; the tests point it
  at an empty folder (`scripts/test-env.mjs`, `e2e/run.mjs`), so a daemon under test never offers, wakes or starts a
  session of an app it would find there (a running Antigravity, by its hub file).

- **A new session in an app that hosts several agents** (`packages/daemon/src/host-starters.ts`, `startByHost` in
  `daemon.ts`; `HOST_STARTER_PREFIX`, `SESSION_HOSTS` in the protocol): Paseo and Orca. `HostStarters` asks each
  host's own command line (`hostProgram`: `OPEN_ARTIFACTS_PASEO` / `OPEN_ARTIFACTS_ORCA`, a path or `off`, else `PATH`,
  else where the app installs it, `~/` being `appHome`) for its agents: Paseo's providers that are enabled and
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

- **Where a new artifact goes** (`Tools.place` in `packages/daemon/src/tools.ts`, `project.ts`, `settings.ts`,
  `config.ts`): a `publish` that names no `folder` is placed by `artifactsLocation`, `home`
  (`<homeWorkspace>/<project>/<slug>`) or `workspace` (`<workspace>/<artifactsDir>/<slug>`). Highest first: the call's
  `folder`, then its `location`; a confined daemon (always the workspace; `location: "home"` is `not_granted`); the
  person's `projects[<project>]` entry in `settings.json`; the project's own
  `<project>/.agents/open-artifacts/settings.json` (`PROJECT_SETTINGS_FILE`; only `PROJECT_SETTINGS_KEYS`,
  `artifactsLocation` and a relative `artifactsDir` that stays inside, are read, every other key is ignored since a
  repository is untrusted); the person's `artifactsLocation`; the harness profile's `policy.artifacts` (`workspace` in
  every shipped profile but `pi`, `omp` and `hermes`); `home`. `artifactsPlacement` reads the files on each call and reports each value's
  source. `projectOf(workspace)` walks up to the top of the Git checkout (never past it, never to the home folder,
  never taking the person's own settings file for a project's): the nearest settings file's folder is the project,
  else the checkout's top, else the workspace; a linked worktree (`.git` file with a `commondir`) has the main working
  tree's identity, read from the files without running `git`. `homeProjectDir` names the project's folder after it
  and marks it with `.open-artifacts-project.json`; a taken name gets 4, 8 or 16 hex digits of the path's sha256. The
  record keeps `project` (`ArtifactRecord.project`, never in `.artifact.json`), and "this project's artifacts" in
  `list`, `quickstart`'s `existing` and `related` are the records of the caller's project or under its workspace.
  The Library API hands the project on as `ArtifactView.project`. Both lists show and filter by it with the protocol's
  `projectChoices` and `projectName`: the daemon's home page (`packages/shell/src/home`: a chip on each card, a row of
  projects above the grid, and `forHost` counting an artifact made for the host workspace's project as the workspace's)
  and the library page (`packages/library-page`: `PageArtifact.project`, `Filters.projects`, the filter menu's Project
  submenu, the search), which Desktop and the DSH plugin mount.
  When the location came from the harness default and the daemon makes `<workspace>/<artifactsDir>/` in a Git checkout,
  it writes a `.gitignore` (`*`) there. A `root` outside the caller's workspace adds a note to the create result (the
  agent may send files with `publish`'s `files`). `open-artifacts config [list] | get | set | unset [--project | --local]`
  reads locally (`configList`) and writes through the Library route `config.set` (`configSet`: the person's file, the
  project's file, or the person's `projects` entry), which refuses another origin and an agent's session (`personOnly`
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
  dispatcher only (an action's own is removed). Tested in `e2e/workspace-confinement.test.mjs`.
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
  on Windows) is left at the old one (`moved`; if the link cannot be made the rename is undone, and a failed rename
  uses the old one, `move-failed`); with neither, the new one. It checks the new folder before the old one so a
  process that lost a race to rename sees the winner's folder; the result is cached per user home. The daemon logs the
  choice's `note` to `daemon.log`, and the `home` doctor check warns with its `fix` for `both` and `move-failed`.
  Desktop's `profile.ts` resolves it only for an unguarded run (`findHome`), and a guarded one refuses either default.
  Also read: the project file `.agents/open-artifact/settings.json` when the new one is missing
  (`projectSettingsFileIn`; `config set --project` writes whichever exists), the project marker
  `.open-artifact-project.json`, `~/OpenArtifact` as the default `homeWorkspace` when `~/OpenArtifacts` is missing
  (`defaultHomeWorkspace`, also Desktop's `folders.ts`), the machine policy file under `Open Artifact`/`open-artifact`
  (`newOrLegacy`), the host's `~/.open-artifact-host` (`dataDirOf`) and the motion type's old TTS cache. Tested in
  `packages/harness-kit/test/legacy.test.ts`, `packages/daemon/test/legacy-names.test.ts`,
  `packages/type-server/test/legacy-env.test.ts`, `packages/host/test/data-dir.test.ts` and
  `e2e/legacy-home.test.mjs`. User docs: `docs/settings.md#names-from-before-023`.

- **Types people make**: `open-artifacts types new | check | from | enable | disable | trust | untrust | list` and the
  Library routes `types.new`, `types.check`, `types.from`, `types.enable`, `types.disable`, `types.trust`
  (`packages/daemon/src/type-authoring.ts`). The routes refuse any `Origin` but the daemon's own (`http://<one of its
  hosts>`), even with the token, and a cross-site `Sec-Fetch-Site`; `types.enable`, `types.disable` and `types.trust`
  also refuse a call that says it comes from an agent's session (`X-Open-Artifacts-Agent`), and the CLI refuses them
  there (`personOnly`, `type-enable`/`type-disable`/`type-trust`/`type-untrust`). Each change is logged as an
  `audit:` line, reloads the settings and broadcasts `types/changed`. The `types` route's `projects` lists the types of
  known project folders (session workspaces, trusted projects, the home workspace, projects a type was made in) for
  the home page's Types tab. `type.icon` is a Library read: `api()` sends every other `type.*` name to the Type API.
  `types.from` takes `{artifact}` (a page artifact) or, with the token only, `{path}` (an absolute path to a page saved
  from claude.ai, `typeFromSaved`: `stripFrameRuntime`, `withInferredCapabilities` from `capabilitiesUsed`,
  `metadata.json` read as untrusted one-line text, `SKILL.md` from the `notes-for-claude` block via `pageNotes`).

- **Restarts**: `open-artifacts daemon restart` (refused in an agent's session, `personOnly` `daemon-restart`) and the
  kit's `restartDaemon` / `Harness.daemon.restart()` stop a daemon that answers its health check (`replaceDaemon`),
  wait for its process and start another (`ensureDaemon`); `HarnessClient.across` holds the kit's reconnects meanwhile.
  `Harness.daemon.stop()` (the kit's `stopDaemon`, also under `restartDaemon`) stops it the same way and then
  `HarnessClient.halt` keeps that harness from starting it again (no reconnect; a call that would connect fails with
  `disconnected`; the state is `stopped`) until `daemon.start()`, `daemon.restart()` or `ready()`; its answer lists the
  other connections (`harnesses` adapters) because their kits, with `autoStart`, start the daemon again.
  The Library routes `types.servers` (the running type servers and their state) and `types.restart` (`{id}`: stop one;
  the next page open starts it again) are for the person's app: `types.restart` takes a JSON `POST` from the daemon's
  own origin or the token, refuses another origin and `X-Open-Artifacts-Agent` with 403 `not_granted`, and logs an
  `audit:` line.

- **Type packages** (`packages/protocol/src/type-package.ts` for the rules, `packages/daemon/src/type-packages.ts`,
  `packages/daemon/src/artifact-import.ts`): `types pack` (in the CLI process: `types check --for-share`, then
  `zipBytes`), `types install | update | uninstall` and `import` (through the daemon's routes `types.preview`,
  `types.install`, `types.update`, `types.uninstall`, `artifacts.import`, so each is an `audit:` line). A preview reads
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
  answers `sandbox: RESTRICTED_FRAME_SANDBOX`, which the outer page sets on the inner frame. The daemon does the same
  for a restricted static type in `staticEntry`, puts `sandbox` in `ShellBoot` for the Shell's `Stage` frame and sends
  `frame-src http://*.frame.localhost:<port>` on that Shell page. `restrictedTypeNotice` gives the type's
  `third_party_notice`; reads of such an artifact add `PAGE_CONTENT_NOTICE` (`pageContentFields` in `tools.ts`).
  Links out of a folder are neither served nor written through (`realInside` in `paths.ts`, `staysInside` in the
  server-sdk's `frame/files.ts`, used by publish, db, assets, comments and `artifact-type/`; the stores take it as
  `LINK_GUARD`, a host without links passes `PLAIN_GUARD`). Artifacts record `typeUid` (and `typeSource`) in the record and `.artifact.json`;
  `typeMismatch` refuses open and writes, and `readArtifactArchive` finds an import's type by that uid. A static type's
  `artifact.archive` is zipped by the daemon (`archiveEntries`); frame-host answers `/__open-artifacts/archive` itself.

- **Page artifacts**: `Artifact publish` takes `capabilities` for a `page` artifact only (omitted keeps, `{}` clears,
  an object is the whole set), kept in the record (`ArtifactRecord.capabilities`) and `.artifact.json`; frame-host in
  page mode grants exactly those (plus `artifact` and `permissions`). The frame runtime defines `window.claude` as a
  read-only alias of `window.openArtifacts` unless the page already has one. `LinkHub` publishes a page only to a site
  whose `hello` says `features.pages` (`PAGE_NO_SITE` otherwise; custom static and page-style types stay
  `CUSTOM_NO_SITE`; a custom frame type, `isSiteKindType`, goes to a site whose catalog has it: see Site types). The declaration does not travel with files (`.artifact.json` is not `linkSynced`): after a
  publish the daemon sends a changed one by `link.capabilities`, and takes the owner's change on the site from the
  `artifact` event's `capabilities`; `ArtifactRemote.capabilities` is the last agreed one, so neither side echoes.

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
  `OA_CONTENT_SAME_SITE` the engine is off. The site MCP's `publish` takes `capabilities` for a page (owner only);
  `link.import` and library uploads take a page by its `.artifact.json` (`importArchive`'s `markerTypes`).

- **Site types** (`packages/host/src/core/catalog/site-types.ts`, `core/link/types-routes.ts`,
  `packages/host/src/node/site-types.ts`): migration 10 adds the `types` table (uid primary key, id unique, version,
  publisher, visibility, sha256, capabilities, network, `unpublished`). `SiteTypes` holds the rules, pure over a
  `SqlDriver` (`plan`: built-in, reserved and taken ids, uid and version shape, who manages it, same version other bytes;
  `mayPublishTypes` for `OA_TYPES_PUBLISH`, forced `off` with `OA_CONTENT_SAME_SITE`; `mayListSiteType` /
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
  `home/components/SiteTypes.tsx`) draws the Types tab (`cloud.siteTypes`) and the type page as text. The daemon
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
  `THIRD_PARTY_NOTICE`. The Shell home (`lib/connected-site-types.ts`, `home/components/ConnectedSiteTypes.tsx`)
  reads it when the Types tab mounts and installs through `InstallTypeDialog` (`types.preview {url}`, then
  `types.install`).
  The Cloudflare host keeps the catalog too (`packages/host-cloudflare/src/site-types.ts`): `SiteTypeServices` over D1
  (`type_packages`, `type_package_chunks`: 768 KiB chunks, 16 MiB a package, a version served only once `complete`),
  made on first use; an artifact's object copies its type's served files into its own SQLite (`catalogFrameTypes`,
  keyed `uid@version:sha`, a second `RoomFrameTypes` source after `bundledFrameTypes`); a changed row reaches rooms
  through the hub (`/types/watch`, `/types/changed` → the room call `type-changed`), with the room's own row check as
  the fallback (2 s per request, 30 s while pages are connected). While the site runs pages (`site.pages`, never under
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
  A restricted page whose origin is one the inner shell uses is refused at mount (`same_origin`). `local.ts` is
  frame-host's environment (`localFrameEnv`: loopback admission, the owner as every viewer, the type folder,
  `CLIENT_DIR`, `fs.watch`) and its Node HTTP adapter (`FrameSite`, `mountFrameSite`); `core.ts` imports no Node-only
  module (`test/frame-env.test.ts` walks its import graph).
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

One artifact gets a read-only link at the official share service (`share.endpoint`, default
`https://open-artifacts.ai`). The person decides it: the command line (`open-artifacts account`, `open-artifacts share`,
`packages/daemon/src/cli-share.ts`) and the Shell's Share panel ("Anyone with the link",
`packages/shell/src/lib/web-share.ts` for its states and sentences, `SharePanel.tsx` for the section) drive the daemon's
`webshare.*` routes; no MCP tool reaches
them, and a request with `X-Open-Artifacts-Agent` or from another origin is refused. Contract and shapes:
`packages/protocol/src/share.ts` and [docs/spec/share-service.md](../spec/share-service.md).

| Module (`packages/daemon/src/`) | Responsibility |
| --- | --- |
| `web-share-client.ts` | The service's HTTP API (`/api/v1`): meta, device approval, `/me`, shares, contents, uploads, commit. Never follows a redirect; turns `{error}` bodies into `OpenArtifactsError` with the extras in `current`. |
| `web-share-files.ts` | What of a folder is shared (the export's files minus history, comments, `_agent/` and dot files; uploads at `_blob/<id>`), the names left out, sha256s cached by size and mtime, the listing digest. |
| `web-share.ts` | `WebShareHub`: tokens (`share-accounts.json`, 0600, forgotten on a 401), sign-in polling, first share, update (only what changed is uploaded; restarted once if the folder changes meanwhile), stop, settings, refresh, list; `share-pending.json` (uncommitted first shares, deleted at start); `share-ended.json` (how a share ended without this computer stopping it, kept across restarts; a removed share the service restored gets the next share's revision, so its link stays); auto-update (`fs.watch`, 30 s quiet, at most one start a minute per artifact, one at a time, backoff to 30 min, `rate_limited` waits for `retry-after` and shows only after three in a row, stops on failures waiting cannot fix). Events `webshare/progress` and `webshare/account` go to the Shell and the home page only. |

The record keeps `share` (`ArtifactWebShare`, with the listing digest of the last revision sent, so a restart tells
what changed while the daemon was off); `ArtifactView.webShare` shows it (the Share button, the home page and the
library page mark it). `ShellBoot.webShare` says the daemon offers sharing. With `share.enabled` false, stop, refresh,
list, status and the account still answer; share, update, facts, sign-in and settings are refused. Deleting a shared
artifact keeps its share (the record goes to the trash and can come back): the delete answer carries
`webShare {url, manage}` (the agent's, `web_share`). Tests use the fake service in `e2e/lib/fake-share-server.mjs` on
`127.0.0.1` (`packages/daemon/test/web-share*.test.ts`, `e2e/shell-web-share.test.mjs`).

## Harness API & agent-product integration

Agent apps integrate through the Harness API, JSON-RPC 2.0 over the WebSocket `/__harness` (subprotocol
`open-artifacts-harness`), over HTTP long polling, or over `open-artifacts harness --stdio`. The user-facing guide is
`docs/integrating.md`; the references are `docs/spec/harness-api.md`, `docs/spec/embed.md` and `docs/spec/profile.md`.

| Module (`packages/daemon/src/`) | Responsibility |
| --- | --- |
| `harness.ts` | The WebSocket and polling endpoints, `hello`, sessions, tool calls, `host.open`, `wake.deliver`, events. |
| `harness-features.ts` | The feature names `hello` lists and the protocol versions (`PROTOCOL_MIN`/`PROTOCOL_MAX`). Within a version, only additions. |
| `stdio-bridge.ts` | `harness --stdio`: JSON lines on stdin/stdout; starts the daemon, says `hello` with the token, reconnects and attaches sessions again. |
| `harness-profiles.ts`, `hook-dialects.ts`, `nudge.ts`, `session-starter.ts` | Shipped (`packages/daemon/harnesses/*.json`), adapter-reported and person-added profiles; hook input/output formats; waking idle sessions; starting a session of an app by its profile's `start` command. |
| `harness-skill.ts` | `skill.get` and `commands.list`: the skill and the per-type commands rendered for a harness. |
| `harness-embed.ts`, `harness-view.ts` | Declared host origins and view tickets for top-level views; `view.open` (this daemon's own artifacts only, `localArtifactIdOf`; no session); `view.context` for the owner session. |
| `ownership.ts`, `release-guard.ts` | Which session owns an artifact (and when that moves); artifacts written by a newer type release are read-only. |
| `runtime.ts`, `cli-runtime.ts`, `sea.ts` | Runtimes on this computer, update policy and checked updates, `open-artifacts runtime …`; the single executable's entry (`scripts/build-sea.mjs`). Updates always come from `@openartifactsai/cli`, also when the running runtime is the bridge `@open-artifact/cli` 0.23.0 (`REGISTRY_SCOPES`: an `.npmrc` registry for either scope, the new one first); a runtime registered by a 0.22 adapter is copied in as well. |
| `doctor.ts`, `doctor-checks.ts`, `doctor-location.ts`, `doctor-remote.ts`, `doctor-conformance.ts` | `open-artifacts doctor`: setup checks (including `node-children`, how type servers run), where artifacts go (`home-workspace`, `artifacts-location`, `project-settings`, `settings-projects`, for `--workspace` or the current folder), remote-type probes, and with `--session` the conformance run of a running app. |
| `servers.ts`, `node-children.ts` | Type servers: start, ready, restart on a type change, idle stop. A server whose command is `node` runs as a child process (the daemon's executable with `ELECTRON_RUN_AS_NODE=1`) or, when the daemon runs inside an Electron process (`process.type` set, as in a utility process, which an app with the `RunAsNode` fuse off uses), in a worker thread of the daemon; decided from how the daemon runs, nothing is started to find out. `OPEN_ARTIFACTS_NODE_CHILDREN=process\|threads` forces one; the choice is in `/__open-artifacts/health` as `nodeChildren`. |

The kit (`packages/harness-kit/src/`) mirrors this from the app side: `harness.ts` (`createHarness`), `client.ts`
(the JSON-RPC client), `runtimes.ts` (which runtime to start), `daemon.ts` (`ensureDaemon`; a host's `daemon.spawn` starts
the process itself, as an Electron app does with `utilityProcess.fork`), `skill.ts`, `context.ts`, `legacy.ts` (the names before 0.23), `embed/` and `testing.ts`.
A runtime folder built here also answers to its names before the rename (`LEGACY_RUNTIME` in `runtimes.ts`; the folder's
`scripts/open-artifact.mjs`, `vendor/open-artifact.mjs` and `openArtifact.protocols`, see
`docs/references/build-test-release.md`), so the kit and daemon of 0.22 inside plugins installed then find, copy and
start it; this kit reads either entry and either field, and keeps the old runtime variables out of a started daemon.
Shell-side, `packages/shell/src/shell/bridge.ts`, `view-channel.ts` and `lib/host-origins.ts` speak the host messages
of `packages/protocol/src/shell.ts`. `bridge.ts` relays the page's `saved` and `leaveLosesWork` to the host as `saved`
(deduplicated, `null` while a page loads); `caps.switcher` (`offersSwitch` in `shell/model.ts`) drops the title menu's
Switch artifact.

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
(`roleOf`) and the host (`caps.toolbar`): the local owner, a type server's own Shell and its guests, a cloud site's
roles, and the snapshot view. A page that mounts the Shell's `App` itself to show a read-only snapshot to anyone with a
link sets `ShellBoot.snapshot` (the home link, when it was updated) and calls `setSnapshotActions` (`shell/snapshot.ts`:
the main action, whose state machine is `nextRunState`, and the rows of the menu the title opens, cleaned by
`menuRows`; the bar's title is `'snapshot-menu'` when there is an updated time or a row). The store keeps such a boot as a viewer's
with no daemon behind it (`bootAsKept`: `typeServer: { role: 'viewer' }`), and `App` leaves out the Ask pane and the
usage notice. See [embedding](../integrating/embedding.md#a-read-only-snapshot-for-anyone-with-a-link).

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
storage is keyed by that id (the whiteboard keeps its camera, saved copy, load marker and agent status this way).
