# Build, test, and release reference

Load this reference when building packages/plugins/WASM, running tests, or preparing an npm / GitHub release.

## Prerequisites

- **Node.js 22.18+** (workspace uses native TypeScript stripping for tests/scripts and Node's built-in `node:test`).
- **Rust toolchain** (only when editing `crates/`): `cargo`, `wasm32-unknown-unknown` target, `wasm-bindgen`, `wasm-opt`.
- **Chrome / Chromium** (for browser checks in `npm run e2e` and Motion `stills`).

## Build pipeline

The build embeds Motion’s built-in card fonts and their license texts in `motion-tools.html`. After changing them, rebuild and run `npm run e2e -- --only motion` to check both an installed editor and offline stills.

```bash
npm ci                         # Install workspace dependencies
npm run build                  # Full build: cli, support, editors, types, shell, frame, dsh
node scripts/build-skill.mjs   # The skill (skills/open-artifacts/) and its OMP rendering (plugins/omp/skills/)
node scripts/build-plugins.mjs # Build unified skill + dist/plugins/<name>/ + marketplace manifests
```

`scripts/build.mjs` keeps existing editor outputs in place while rebuilding each editor (cleaning only unknown folders under `dist/server/editors/`) and verifies every server-backed type in `dist/server/` at the end of a full build. `scripts/vendor-types.mjs`, `scripts/build-skill.mjs`, `scripts/build-plugins.mjs`, `scripts/build-npm.mjs`, `scripts/build-sea.mjs`, `plugins/dsh/scripts/build.mjs`, and `apps/desktop/scripts/build-runtime.ts` all fail fast if any built-in editor (`editors/<type>/index.html`), the page a doc's export draws diagrams and formulas in (`editors/docs/draw.html`) or required runtime file is missing, so partial or concurrent builds cannot produce broken skills, plugins, npm packages, or desktop runtimes.

#### Shared page files

The built editors repeat fonts, workers, WebAssembly engines and the Shell. `vendorTypes()` (`scripts/vendor-types.mjs`) writes each of them once into the skill's `vendor/type-server/`: files with the same bytes become one file, in `shared/` or where the first one is, and `files.json` says where the others are. Everything made from the skill has this layout (the npm package, every plugin, Desktop's runtime through `apps/desktop/scripts/build-runtime.ts`, the single executable); `dist/server/` and a type's own `scripts/` do not. `files.json` holds:

- `moved`: a place a page asks for (`editors/sheets/assets/x.woff2`) and the file that answers it. The type server reads page files only through `readPageFile` (`packages/type-server/src/page-files.ts`), which falls back to this list, so an address never changes. Code that reads a page file must go through it as well.
- `types`: the engines outside `editors/` and the types that use them (`sheets.wasm`, `motion-tools.html`, `pdf-reader.mjs`, `pdf-cmaps`). A new file at that level that belongs to some types goes on this list; one that is not on it counts as everyone's.

`packRuntime` (`packages/harness-kit/src/runtime-pack.ts`, `open-artifacts runtime pack`) reads the same file to make a runtime with some of the built-in types. It keeps the manifest of each type it leaves out, so the daemon can name it, and writes `types` and `packed: true` into `vendor/runtime.json`. Tests: `scripts/vendor-types.test.mjs`, `packages/type-server/test/page-files.test.ts`, `packages/harness-kit/test/runtime-pack.test.ts`, `packages/daemon/test/packaged-types.test.ts` and, on the real package in Chrome, `e2e/runtime-pack.test.mjs`.

`scripts/plugin-wrappers.mjs` is shared by `build-skill.mjs` and `build-plugins.mjs`. `build-plugins.mjs` writes `dist/plugins/<name>/` (a plugin's own files, bundled where needed, plus the skill in `skills/open-artifacts/`, its `SKILL.md` rendered in the form the app needs (`packages/daemon/src/plugin-skill.ts`), or at the plugin's root for a plugin in `SKILL_AT`: WorkBuddy, which loads every `SKILL.md` under a plugin's `skills/`, and Kimi Work, which takes a plugin's root `SKILL.md` as its only skill when its manifest names no `skills`; the build refuses plugin files where the skill goes); `build-skill.mjs` also writes the same plugin files without the skill to `skills/open-artifacts/vendor/agent-plugins/<name>/`, with the marketplace files in `vendor/agent-plugins/marketplace/`. The `open-artifacts agents` command installs from that folder, so the skill, the npm package `@openartifactsai/cli`, Desktop's runtime (`apps/desktop/scripts/build-runtime.ts`) and every plugin's copy of the skill carry it, and `scripts/vendor-types.mjs` checks it is there. A unit test (`packages/daemon/test/agent-apps-files.test.ts`) asserts a plugin the engine assembles from the skill is identical to `dist/plugins/<name>/`; it skips itself until `npm run build`, `node scripts/build-skill.mjs` and `node scripts/build-plugins.mjs` have run. After changing a plugin's files, run both skill and plugin builds.

For Copilot, `scripts/publish-plugin-repo.mjs` checks that `dist/plugins/copilot/` contains the Agent Plugins 1.0.0
manifest `plugin.json`, the server configuration `mcp.json` and `com.github.copilot/hooks/hooks.json`.
Keep its `PLUGIN_REPOS.copilot` entry in sync with `plugins/copilot/`.

A plugin in `LIGHT_SKILL` (`plugins/doubao`, for Doubao Work, whose personal plugins hold only skills and at most 16 MB)
gets no copy of the skill: `writeWrapper` writes a light skill into it instead, `skills/open-artifacts/SKILL.md`
rendered for its harness in a separate process. The build points both the OS home (`HOME`, `USERPROFILE`) and
Open Artifacts homes at a temporary folder so private types in `~/.agents/artifact-types` stay out of the bundle.
`doubaoSkillFile` gives it the front matter Doubao Work takes and fails on a `description` over 300
characters. The plugin also includes the skill's `reference/` and `scripts/open-artifacts.mjs`, the launcher bundled with esbuild from
`plugins/doubao/src/launcher.ts` (Node 22, no dependencies, about 90 KB). `LEFT_OUT` keeps its `src/` and `README.md`
out. Its copy in `vendor/agent-plugins/doubao/` is the whole plugin. `build-plugins.mjs` also writes
`dist/plugins/open-artifacts-doubao.zip` (`writeDoubaoZip` in `packages/daemon/src/doubao-package.ts`, the same bytes for
the same folder) and fails when `doubaoZipProblems` finds one of Doubao Work's rules broken: at most 16 MB, 1024 entries
and 2 MB a file; `plugin.json`'s name and its `com.doubao` texts and icon (PNG or JPEG, 512×512, at most 500 KB); each
SKILL.md's `name` equal to its folder, a `description` of at most 300 characters, `metadata.display_name` and
`display_description`; no hooks, no app module, no `com.doubao/cli.json`, no MCP server that is not remote HTTPS, no
links.

`plugins/grok-bot` (Grok Bot) is in `LIGHT_SKILL` with no launcher: `grokBotSkillFile` gives the SKILL.md rendered for
`grok-bot` its front matter and a section on commands that do not run, and the command line in it is the profile's `cli`
at this build's version. `build-plugins.mjs` also writes `dist/plugins/open-artifacts-grok-bot.zip` (`writeGrokBotZip` in
`packages/daemon/src/grok-bot-package.ts`) and fails when `grokBotZipProblems` finds a problem.

`plugins/minimax` (MiniMax Code, which loads no plugin of more than 1024 files or 64 MiB, nor one with paths beyond
ASCII letters, digits, `.`, `_` and `-`) is in `LIGHT_SKILL` too, with no `harness`: its `skills/open-artifacts/` holds
the skill's own `SKILL.md` and `reference/` as they are, and `scripts/open-artifacts.mjs` bundled from
`plugins/minimax/src/launcher.ts`, which its MCP server (`open-artifacts.mcp.json`) and hooks (`hooks/hooks.json`) run
as well. Both launchers are settings over `packages/daemon/src/light-launcher.ts`. `LEFT_OUT` keeps only its `src/`
out, and its copy in `vendor/agent-plugins/minimax/` is the whole plugin. `build-plugins.mjs` fails when
`miniMaxPluginProblems` (`packages/daemon/src/minimax-package.ts`) finds one of MiniMax Code's rules broken in
`dist/plugins/minimax/`, and `build-skill.mjs` checks `vendor/agent-plugins/minimax/` the same way: at most 1024 files,
2048 entries, 16 MiB a file and 64 MiB in all, no links; portable ASCII paths (at most 512 bytes, 128 a segment, 16
segments, no Windows device names, no two that differ only in case); `.minimax-plugin/plugin.json` and no root
`plugin.json`; the MCP file's schema, with `./` arguments inside the plugin; hooks of known events, `type: "command"`,
an integer timeout of 1 to 10 seconds and no `args`, `shell`, `if` or `async`; each skill's `name` and `description`.

`plugins/trae` (Trae) is a wrapper like Cursor's: the build adds the skill in `skills/open-artifacts/`. Trae
documents no plugin format and has no checker, so after a change to its manifest or `.mcp.json`, look in the app: copy
`dist/plugins/trae/` to `~/.trae/plugins/local/open-artifacts/current`, open one window with a folder and one without
(`Trae.app/Contents/Resources/app/bin/trae -n [folder]`), and see that the server connects in both (**Marketplace →
Manage → MCP**, or `mcp-servers-host.log` in the newest folder of `~/Library/Application Support/Trae/logs/`).

`plugins/gemini` (a local MCP connector for the Gemini app on macOS)
is in `LIGHT_SKILL` too, with no `harness`, laid out as MiniMax Code's: the skill's `SKILL.md` and `reference/`, and
`scripts/open-artifacts.mjs` bundled from `plugins/gemini/src/launcher.ts`. Beside them, `mcp.sh` (kept executable) is
the line Gemini runs, `/bin/sh <folder>/mcp.sh`: it finds Node.js 22.18+ (PATH, Homebrew, Volta, nvm, fnm), else Open
Artifacts Desktop's executable with `ELECTRON_RUN_AS_NODE=1`, and runs the launcher with `mcp --harness gemini`.
`LEFT_OUT` keeps its `src/` and READMEs out. `agents install gemini` copies its `vendor/agent-plugins/gemini/` into
`<home>/gemini/open-artifacts/` and registers the launcher in Gemini’s existing local connector store after approval.
For a manual check on macOS, open Gemini once, install from Desktop’s **Agent plugins**, choose **Allow Full Access**,
then quit and reopen Gemini. Check **Customize → Connectors → Custom apps** for **Open Artifacts**. Uninstall from
Desktop, reopen Gemini and check that the connector is gone and other connectors remain.
Each release also includes `open-artifacts-gemini.zip`. The Gemini connector has no separate repository.

### Partial builds

- `node scripts/build.mjs --only <part>` where `<part>` is one of:
  - `cli` — bundles `dist/server/cli.mjs` (type server + standalone CLI)
  - `support` — bundles `dist/server/support.js` (`.dc.html` runtime)
  - `editors` — runs Vite builds for all 8 editors in `packages/*-editor` (each in its own process)
  - `types` — copies `dist/server/` into every `artifact-types/<type>/scripts/`
  - `shell` — builds `dist/daemon/shell/` and `dist/daemon/home/` (a site's home page and, in `home/library/`, the library page the daemon serves at `/` and MCP Apps views frame); the media providers' browser build (`packages/media-providers/browser-build.mjs`) goes into `dist/daemon/shell/assets/media-providers-<hash>.js`, which both pages load on a site's first media use
  - `frame` — builds `dist/daemon/frame-host/`; its `client/` holds `runtime.js`, `page.js`, `shell.js` and `imports.js`, plus `print.js`, `markdown.js`, `review.js` and `translate.js`, which `page.js` loads when the shell first asks for them, `sample.js`, `mcp.js` and `mcp-shell.js`, which a page loads only on its first `use("sample")` or `use("mcp")`, and `media-shell.js`, which the inner shell loads on a site page's first media call
  - `dsh` — builds `plugins/dsh/` (`lib/`, the vendored daemon in `vendor/`, and the launcher `scripts/open-artifacts.mjs` that makes the folder a runtime folder); `lib/client.js` bundles the library page from `packages/library-page`, with React left to DSH's loader
  - `media` — bundles `dist/media-providers/media.mjs` from `packages/media-providers/src/bin.ts`, with a `package.json` naming the package and its version and the README: the command source the daemon runs for speech, transcripts, pictures, music, sound effects and video. The only code that calls a vendor's media endpoints; none is in the daemon, the runtime, `model-gateway` or a type. One JavaScript file because Node strips no types inside `node_modules`, where a downloaded copy lives. Not committed; Desktop's `build-runtime.ts` and `build-npm.mjs` require it
  - `opencode` — validates the OpenCode Desktop plugin in `plugins/opencode/gui/`, including the `./gui-experimental` export (`plugin.toml`, contract 1.22), `init.js` and `locales/{en,zh}.json`. The package ships these files as written.
  - `sea` — the single executable `dist/sea/open-artifacts-<platform>-<arch>` for this platform (`scripts/build-sea.mjs`; `--node <file>` or `OPEN_ARTIFACTS_SEA_NODE` picks the Node to embed, an official build of Node 25.5+). Never part of the full build; needs `npm run build` and `node scripts/build-skill.mjs` first.
- `node scripts/build-plugins.mjs --only <app>` — builds one plugin (`claude-code`, `codex`, `cursor`, `copilot`, `antigravity`, `grok`, `zcode`, `devin`, `hermes`, `workbuddy`, `kimi`, `minimax`, `trae`, `doubao`, `grok-bot`, `chatgpt`, `gemini`, `orca`). Pass `--no-skill` to reuse an already-built skill. `orca` carries no skill: its worker is bundled to `dist/main.mjs`. `doubao` and `grok-bot` carry their light skill and also write `dist/plugins/open-artifacts-<app>.zip`.
- `node scripts/build-wasm.mjs` — compiles Rust crates under `crates/` and updates committed output under `packages/wasm-*/generated/`.

After a full build, `sh deploy/docker/stage.sh <empty-directory>` prepares the host files the Dockerfile copies into
the image. `packages/host/test/docker-stage.test.ts` compares the reference files remote MCP can read there with
those in the checkout. It also checks that the Dockerfile copies every file `scripts/build.mjs` imports at the top:
the image is built from part of the repository, so import what only one `--only` target needs where that target runs.

After a full build, `npm run build` in `deploy/cloudflare` (its own `npm ci` first) bundles the Cloudflare Workers.
`OA_WORKER_ENTRY=<file>` replaces the entry of the site Worker, `dist/site/worker.js`, and of no other. A relative path
is resolved from the build's working directory. See
[What the build does](../../deploy/cloudflare/README.md#what-the-build-does).

## Testing & verification

```bash
npm run typecheck                     # tsc -p tsconfig.json
npm test                              # scripts/run-tests.mjs across packages/*, plugins/*, examples/*, scripts (shared-process pure pool + process-isolated pool)
npm run test:unit                     # Shared-process pure unit pool only
npm run test:integration              # Process-isolated stateful, server, Chrome and subprocess tests only
npm run test:integration -- --shard 1/3  # First of three isolated shards, after npm run build
npm run test:packaging                # No-browser packaged plugin and runtime lifecycle E2E suites (agents, doubao, grok-bot, minimax, dsh-quit, watch-exit, legacy-runtime, runtime-update)
npm run check                         # typecheck + unit/integration tests
npm run e2e                           # Full E2E suite (requires npm run build first)
npm run e2e -- --only slides,docs     # Run selected E2E suites (docs brings docs-2/docs-3; design brings design-2/design-3; motion brings motion-2; slides brings slides-2 to slides-8; whiteboard brings whiteboard-2)
npm run e2e -- --no-browser           # Skip Chrome DevTools checks (E2E_BROWSER=0)
npm run e2e -- --keep                 # Keep temp artifact directories and print their paths
npm run e2e -- --concurrency 4        # Suites at once (default: two for every three cores and one for every 3 GB of memory, 2 to 12; longest suites start first)
npm run e2e -- --only owner-access    # Chrome checks HTTPS sign-in and editing with a temporary test certificate (the rest: owner-access.test.ts in npm test)
npm run e2e -- --only agents          # `open-artifacts agents`: fake claude/codex/copilot/grok/hermes/pi/omp/devin on PATH, a fake opencode (version 1, then 2), a fake WorkBuddy command line (OPEN_ARTIFACTS_WORKBUDDY_BIN), a fake Doubao dbx (OPEN_ARTIFACTS_DBX_BIN; elsewhere it names a missing file, so no real dbx or npx runs) and fake Orca, DeepSeek Harness, Doubao Work, Kimi Work and MiniMax Code apps (Kimi's `kimi-daimon` and the Node.js it runs with inside a fake `Kimi.app`; a fake `MiniMax Code.app` and its `~/.minimax`; a fake `Trae.app` and its `~/.trae`, whose hook and MCP server then run on a daemon of their own), throwaway HOME, no real app (needs the built skill)
npm run e2e -- --only doubao          # The Doubao Work plugin's ZIP, unpacked where Doubao puts a skill and run in a task folder: its launcher downloads this build's runtime from a fake npm registry (needs the built skill; no network)
npm run e2e -- --only opencode        # OpenCode 2 if installed, with GUI discovery and simulated window RPC on 2.6.4+
npm run e2e -- --only grok-bot        # The Grok Bot plugin's ZIP, and its skill's own command line run by a shell in a home folder: the real npx, this build's runtime on a fake npm registry (needs the built skill; no network; not on Windows)
npm run e2e -- --only minimax         # The MiniMax Code plugin the skill carries, copied to ~/.minimax/plugins/open-artifacts and run as MiniMax Code runs it: hooks through the system shell, from a read-only copy of the plugin, with MiniMax's input and variables, the MCP server once in the home folder with --no-workspace (needs `npm run build` and the built skill; no network)
npm run e2e -- --only harness-compat  # Agent-app hosts built from examples/harness-node against a real daemon
npm run e2e -- --only type-packages   # Two daemons in two temporary homes: pack on one, install and open on the other, import back
npm run e2e -- --only legacy-runtime  # The harness-kit and daemon of v0.22.0 (from git) update onto the bridge package and start it
npm run e2e -- --only runtime-update  # A runtime update on a fake npm registry, from Desktop's runtime folder to the next version by the delta build-deltas.mjs makes, restart included, and once without the delta (needs `npm run build` and the built skill; no network)
npm run e2e -- --only page-sample,page-sample-harness,page-sample-usage,sheets-sample,page-mcp,host-sample   # Model calls and connectors: fake model endpoints and fake apps, no real model
npm run e2e -- --only home-media      # Settings → Models' Media group in Chrome: add an own-program source (the fake), test each kind, make it the default, move pictures to another; no key in the page or its answers
node scripts/token-budget.mjs         # The size of every text an agent gets, beside its limit (no build needed)
npm run test:sea                      # Build and run the single executable with no node on PATH (not in npm test or e2e)
```

#### Token budget

`node scripts/token-budget.mjs` renders what an agent gets from Open Artifacts and prints each text's characters, its
tokens (an estimate, characters / 4) and its limit, grouped by when it comes: always on (instructions, notes, tools,
skill descriptions), choosing (`quickstart`), on demand (`help` topics, the skill), creating (each type's `SKILL.md`). The
last two lines add up a first artifact made with the typed command, in a plugin with tools and with the full skill. It
reads the sources, with no build, daemon or network, and exits 1 when a text is over its limit.
`scripts/token-budget.test.mjs` runs the same check in `npm test`, and `scripts/type-skills.test.mjs` holds a type's
`SKILL.md` to 16,000 characters. Shorten a text that is over, or move what only some requests need to a `help` topic or
a type's `reference/`; do not raise the limit for it.

`e2e/media-live.test.mjs` calls real vendors with real keys, so it is in neither `npm test` nor a default `npm run e2e`
(nor CI, which has no keys): it is skipped unless `E2E_MEDIA_LIVE=1`, and each vendor is skipped when its key variable
is not set. Load the keys into the environment only, never into a file of the repository or a command's output:

```bash
E2E_MEDIA_LIVE=1 E2E_MEDIA_LIVE_KEYS="openai=MY_OPENAI_KEY,elevenlabs=MY_ELEVEN_KEY,gemini=MY_GEMINI_KEY" \
  node --env-file=<a file of yours with those variables> e2e/run.mjs --only media-live --no-browser
```

`E2E_MEDIA_LIVE_KEYS` names the variable that holds each vendor's key (default `OPENAI_API_KEY`, `ELEVENLABS_API_KEY`,
`GEMINI_API_KEY`, `ARK_API_KEY`); the temporary `models.json` gets only `${NAME}`. `ark` (Volcengine Ark's image
models through the `openai` provider and Ark's address) also needs `E2E_MEDIA_LIVE_ARK_MODEL`, a model id from the
account's list; `E2E_MEDIA_LIVE_GEMINI_MODEL` picks Gemini's picture model (default `gemini-3.1-flash-lite-image`)
and `E2E_MEDIA_LIVE_GEMINI_MUSIC_MODEL` its music model (default `lyria-3-clip-preview`, Lyria 3 Clip, the cheapest).
`E2E_MEDIA_LIVE_ONLY="openai:image,ark:image"` calls only those (`elevenlabs:music`, `elevenlabs:sfx`,
`gemini:music`, `gemini:video` name the others). It spends a little: per vendor one sentence of speech, a transcript
of that clip and one picture at the lowest quality, a call retried once only on a vendor's `upstream_error`; from
ElevenLabs 3 s of music and the shortest sound effect, from Gemini one instrumental music clip (Lyria 3 Clip makes
30 s whatever is asked) and one 3 s video clip at the lowest resolution (waited for up to 30 minutes), each called once
and never again; and no further call to a vendor that refused the key or the quota. It needs `npm run build` (the
providers package in `dist/media-providers/` and the built types) and prints a line per vendor and kind.

The Orca plugin's panel tests (`plugins/orca/test/panel.test.tsx`) need Orca installed and run under its own runner,
`orca plugin test plugins/orca`; they are not in `npm test`.

`scripts/type-skills.test.mjs` (in `npm test`) keeps each built-in type's `SKILL.md` within its size budget and its
`reference/` files reachable by name: see "What goes in `SKILL.md`" in [artifact-types.md](artifact-types.md).

`examples/harness-node`, `examples/host-app` and `examples/harness-stdio` (Python; skipped without `python3`) run against a real daemon in a
temporary home as part of `npm test`. So does `examples/blog-endpoint`, without a daemon: its test also runs the code and the
JSON examples of `docs/integrating/blog-endpoint.md` and its Chinese version. `open-artifacts doctor --harness <name> --session <id> --json` is the conformance
run an agent app can put in its own CI (`docs/integrating/testing.md`).

Sharing to the web is tested against a fake share service, `e2e/lib/fake-share-server.mjs` (types in
`fake-share-server.d.mts`): it runs on `127.0.0.1`, speaks the service's `/api/v1`, and can approve, deny or expire a
sign-in, fail the next matching request (`failNext`), revoke every token, and take a share down (`takeDown`); it also
serves the share pages (`/a/<id>`: 200 live, 410 removed, 404 otherwise), their copy links (`/a/<id>/copy`,
`/a/<id>/copy.json`, each live revision's files on a content origin of its own on `127.0.0.1`) and `/device`.
`packages/daemon/test/web-share*.test.ts`, the Chrome suite `e2e/shell-web-share.test.mjs` (the Share panel end to end)
and `packages/daemon/test/share-copy-cli.test.ts` (a copy made from a copy link, by `open-artifacts import` and `Artifact import`; `e2e/share-copy.test.mjs` opens it in Chrome) use it.
`packages/daemon/test/share-copy.test.ts` serves copy links from a small service of its own, for the refusals and
broken answers the fake does not make. No test calls the real service.

A copy of a design canvas, a slide deck, a design system or a page shared on claude.ai (`open-artifacts import <link>`,
`claude-artifact.ts`) is tested against a fake claude.ai, `e2e/lib/fake-claude-server.mjs` (types in
`fake-claude-server.d.mts`): on `127.0.0.1`, an artifact page per artifact naming a content origin of its own, which
serves `/_f/current/` (a redirect, or 403 for one not shared publicly), `/_f/<ver>/_files.json` (or, for a page of one
file, a 403 there and the document at `/_f/<ver>/`), the version's files and its uploads (`/_blob/<id>`), and lists
every request. The suites `e2e/claude-import.test.mjs` (the command line, `Artifact import` over `/mcp`, the copy in
the Shell in Chrome) and `e2e/library-import-link.test.mjs` (the home page's Import from link) use it;
`packages/daemon/test/claude-artifact.test.ts` has a fake of its own for the refusals and broken answers. No test calls
claude.ai.

A Motion film's source ZIP (`open-artifacts import <file.zip>`, `motion-source.ts`) is tested by
`packages/daemon/test/motion-source-import.test.ts` (both layouts, what is left out, the refusals) and the suite
`e2e/motion-source-import.test.mjs` (a ZIP made in the test the way Motion on claude.ai exports one, imported by the
CLI; a malformed one refused; in Chrome, the film played and the round trip through the page's Export (Code)). It needs
the built Motion type.

`npm test` preloads `scripts/test-env.mjs` (`node --import`), which points `OPEN_ARTIFACTS_HOME_WORKSPACE` at a temporary
folder, and `e2e/lib/target.mjs` does the same for the e2e suites (every suite imports it, so a suite run by hand with
`node --test` is covered too; its folders are removed when the suite's process exits): a test that makes an artifact
without naming a folder never writes into the real `~/OpenArtifacts`. Running one unit test file by hand, pass the
same flag (`node --import ./scripts/test-env.mjs --test <file>`), or use `packages/daemon/test/helpers.ts`, which sets
it too.

`scripts/test-env.mjs` also points `OPEN_ARTIFACTS_APP_HOME` at an empty temporary folder (unless it is set), and so
does `e2e/lib/target.mjs`, which every e2e suite imports (a suite run by hand with `node --test` included): the home
folder `~/` stands for in a profile's `nudge` and `start` (`appHome` in `packages/daemon/src/nudge.ts`; default: the
person's home), where agent apps keep their programs and the files they write while they run. A daemon under test
therefore never offers, wakes or starts a session of an agent app it would find there, such as an Antigravity that
happens to be running on the machine (its hub file is looked for under `~/.gemini`). A command a profile names by an
absolute path or on `PATH` (Codex's `nudge`) is not looked for under it. `helpers.ts` does not set this one, so pass
the preload when running a daemon test file by hand. `session-starter.test.ts` checks that the variable hides an app
running in the person's home.

No test touches the person's own key store. Any home but the default one keeps keys in its files, so does the default one
under a `HOME` that is not the account's, and the tests of moving keys use a store in memory
(`packages/daemon/test/key-store-fixture.ts`). `secret-store.test.ts` also runs the real program of the system it is on:
on macOS on a keychain file it makes and deletes, named to the store by `OPEN_ARTIFACTS_KEYCHAIN` (for tests: a keychain
file to use in place of the login keychain); on Windows DPAPI, which keeps nothing. Linux's `secret-tool` is only tested
through a stand-in.

No test opens anything on the screen of the person who runs it. `scripts/test-env.mjs` and `e2e/lib/no-browser.mjs`
(which `e2e/lib/target.mjs` imports) always set `OPEN_ARTIFACTS_BROWSER=none` and `OPEN_ARTIFACTS_DESKTOP_LAUNCH=off`;
a test of opening sets them itself, with a stand-in for the opener. The e2e suites also have stand-ins for `open` and
`xdg-open` first on `PATH`: a suite in which something asks to open a page all the same fails and names the link (see
`e2e/README.md`).

`scripts/test-env.mjs` also sets `OPEN_ARTIFACTS_PASEO`, `OPEN_ARTIFACTS_ORCA`, `OPEN_ARTIFACTS_APP_LINKS` (the apps
opened by their links: `app-links.ts`) and `OPEN_ARTIFACTS_RELEASE_NOTES` to `off` unless they are set, and so does `e2e/lib/target.mjs` (`helpers.ts` always sets Paseo and Orca): a
daemon under test does not look for the command lines of Paseo and Orca, apps that host several agents, so it never
offers or starts a session in one running on the machine (`hostProgram` in `packages/daemon/src/host-starters.ts`), nor
does it fetch release notes from the web. A test that needs one gives the daemon a stand-in
(`DaemonOptions.hostStarters`, or the variable pointed at a script).

CI and release workflows use `actions/checkout@v7` and `actions/setup-node@v7`, which run on Node 24.

Check (`.github/workflows/ci.yml`) and Check (Windows) (`.github/workflows/ci-windows.yml`) run all the checks
in `npm run check` on Node 24 for every pull request and push to `main`. Each runner runs `npm ci`. Typechecking
reads the sources while four runners each build and test a clean checkout. One runs `npm run test:unit`.
The other three run `npm run test:integration -- --shard i/3`, one-based. The runner assigns isolated files
round-robin after sorting slow suites first. `scripts/run-tests.test.mjs` checks both matrices against discovery
for omissions and duplicates. The original Node 24 status checks require the typecheck and the entire matrix.
A failing shard lets the others finish. A new push replaces an earlier PR run, while main checks are keyed by commit.

The Ubuntu unit runner also runs `node scripts/build-skill.mjs`, `node scripts/build-npm.mjs` (including declaration
emit) and `npm run test:packaging` (packaged plugins and runtime lifecycles). Each Ubuntu test job has its own
Postgres and Azurite services named by `OA_TEST_DATABASE_URL` and `OA_TEST_BLOB_URL`. Without them, as on
Windows, the external catalog, hand-over and storage tests skip. The catalog still runs on PGlite. For a local
run, point the database variable at a server that allows creating and dropping databases.

Windows checks out with LF line endings. Its unit runner reuses the build for serial Desktop acceptance, code pack,
downloads, HTTP teardown, menu, navigation, offline, settings, unsaved-tab recovery and release tests. It then runs
`node scripts/desktop-compat.mjs --fetch`: the newest Desktop release's code, built from its tag, on the runtime of this
checkout. It is there and not in the Desktop release because an npm release without a Desktop release is what brings people
that pair, npm publishing waits for this check, and Electron, the app and its runtime are built there already.
The full Desktop suites and packaged-app tests still run on release. The official marketplace's templates live in their own repository,
[openartifactsai/open-artifacts-templates](https://github.com/openartifactsai/open-artifacts-templates) (`OFFICIAL_MARKETPLACE`),
whose Check workflow builds this repository's `main` every day and on its own pushes and runs `types check
--for-share` on each template, its examples' built-in checks and `marketplace build . --check`: a change here that
breaks a template fails there. Run the E2E suites for
affected types locally with Chrome. The Cloudflare
suites also need `cd deploy/cloudflare && npm ci`; without it they skip, and `npm run e2e` lists them after its totals
with the reason.

#### Tests that also run on Windows

The unit tests pass on Windows, and a new test has to as well. What usually breaks one there:

- **Paths.** Build an expected path the way the code does (`join`, `resolve('/tmp/x')`), not as a literal with `/`:
  on Windows `resolve('/tmp/x')` is `D:\tmp\x`. Entry names inside a zip or a tar always use `/`.
- **Imports.** `import()`, `--import` and an `import` written into a generated script take a URL
  (`pathToFileURL(path).href` or `new URL('./x.ts', import.meta.url).href`), never a path: `C:\…` reads as a URL of
  the scheme `c:`.
- **A child's output.** Split it with `/\r?\n/`: Python and other programs write CRLF to a pipe there.
- **What Windows does not have.** Permission bits (a file reads back 0666), a signal a child can handle or ignore
  (any signal ends it at once), process groups, a `"` or `:` in a file name, renaming a folder something has open. Keep
  the rest of the test running and leave out only that assertion (`if (process.platform !== 'win32') …`), or skip the
  one test with its reason (`{ skip: process.platform === 'win32' ? 'why' : false }`).
- **Programs on the PATH.** A bare name finds only an `.exe`; npm's commands are `.cmd` files.
- **Names under `localhost`.** Only browsers know `docs.type.localhost`. Ask `127.0.0.1` with `http.request` and that name
  as the `Host` header (`fetch` does not let a caller set it).
- **Time.** The runner can take several times as long: wait for a state (`until`), and give a period that must not end
  during a test a minute, not 300 ms.
- **Processes.** Windows shows no other process's environment, gives an orphan no new parent, ends a process without
  its children, and gives an ended process its exit code before it lets go of its files and its port. The desktop
  suite (`apps/desktop/test/lib/env.ts`) lists processes with PowerShell (`Win32_Process`), finds a test's daemon by
  the pid in its `daemon.json` and the processes under it, stops it with `taskkill /T /F`, and waits until it is gone
  from the list; the kit's `stopDaemon` waits for the daemon's port there. Windows reuses pids, so a process counts as
  another's child only when it started after it (an old browser or `winlogon.exe` may name a pid a test's daemon has
  now).
- **The screen (desktop suite).** The app's window is 1280x820. On a smaller screen Windows makes it smaller, and a
  narrow editor hides parts the tests look at (the Slides rail under 1024 px); Check (Windows) and both Windows release
  jobs set the runner's screen to 1920x1080 (`Set-DisplayResolution`).
- **The room in Node.** The room's SQLite file system uses POSIX paths, as in workerd. The product room host suite
  loads hosted code with POSIX path handling on every platform. The standalone room suite is skipped on Windows.

E2E tests copy built `artifact-types/` folders into isolated temporary directories outside the repo and drive them with Node's WebSocket client over Chrome DevTools Protocol (see `e2e/README.md`).

### Desktop app

From the root, `npm run desktop` (`scripts/dev-desktop.mjs`) installs missing dependencies/Electron, always builds
the root runtime and skill plus Desktop, then serves the renderer through loopback Vite with React Fast Refresh and
CSS hot updates. Runtime inputs rebuild the runtime while Electron keeps running: over Node IPC
(`desktop:dev:runtime:stop` / `:start`) the app stops its dedicated daemon, the runtime is copied in, and the app starts
it again and reloads its tabs, so same-version source changes take effect (a tab with unsaved work holds the swap).
Main/preload changes restart Electron only when `r` is typed in the launcher's terminal, since a restart takes the focus. Defaults: gitignored
`.desktop-dev/`, daemon port 4890, new artifacts in `<home>-workspace/` (guarded runs pass
`OPEN_ARTIFACTS_HOME_WORKSPACE`); override with `--home` / `--port`. Agents use the default home's daemon, so a
take-over prompt copied from this run does not reach them (the agent is told so); use `--shared-home` to try that. `--shared-home` runs on the default home and the
daemon the person's agents use instead (`profile.sharedHome`): no runtime handed to the kit (that daemon is never
replaced, and the checkout's runtime is never registered there), no `stopDaemon`, no `runtime.pin`, runtime
updates left on, and runtime changes after the first build rebuild Desktop only (`sharedRuntimeChange`), except a change under
`packages/daemon/` (`desktopRunsChange`), which rebuilds the runtime Desktop carries, since Desktop runs its command
line itself (Agent plugins, `runtime status`). A per-profile launcher lock prevents two watchers
from restarting each other's daemon. Build errors retry on the next edit; restarts respect the unsaved-work guard.
Quit or Ctrl+C cleans up Vite, build processes and the development daemon. Dependency/config/launcher changes need a
new launch; Rust changes need the WASM build. Build subprocesses set `NODE_ENV=production` independently of Vite's
development environment, so the carried Shell/editors use production React. See `apps/desktop/DEVELOPMENT.md` and `.zh-CN.md`.

`apps/desktop/` has its own `package.json` and lock file (Electron, esbuild, React and React DOM pinned); it is not a
workspace and not part of `npm test` or `npm run check`. `build.ts` bundles the main process (`src/` → `out/main.mjs`,
`out/preload.cjs`) and the window's page (`renderer/` → `out/renderer/app.js`, with the library page's `PAGE_CSS` as
`page.css`, `app.css` and `index.html`); React comes from `apps/desktop/node_modules`, one copy.

```bash
npm run build && node scripts/build-skill.mjs   # at the root: the runtime the app carries
cd apps/desktop
npm run setup                                   # npm install + install-electron (Electron 45 fetches its binary here)
npm run build                                   # scripts/build-runtime.ts → resources/runtime, then build.ts → out/ (main + renderer)
npm run typecheck                               # strict TypeScript: app, renderer, build scripts and all tests
npm test                                        # build, then test/*.test.ts one file at a time
npm run package                                 # build, then scripts/package.ts → dist/Open Artifacts-darwin-arm64/Open Artifacts.app
npm run package:release                         # Developer ID + notarization → dist/release/ ZIP, DMG, checksums, report
npm run test:release                            # release validation tests; no Apple credentials needed
npm run test:packaged                           # test/packaged/: the packaged app's checks (package first)
```

`scripts/build-runtime.ts` copies `skills/open-artifacts` (`scripts/`, `vendor/`, `reference/`, `SKILL.md`) into
`resources/runtime` with a `package.json` naming the CLI version, and refuses a skill that is not built or whose version
differs from `packages/daemon`. It also copies `dist/media-providers/` into `resources/runtime/media-providers/`, where
the daemon finds the media providers beside its `vendor/` (so the app never downloads them), and refuses to run
without it. The tests run with no `node` on PATH, a throwaway `HOME`/`OPEN_ARTIFACTS_HOME`, a free
port other than 4800, the window hidden (`--test-mode`), and drive the app over its DevTools port; each stops the
daemons it started by their `daemon.json` pid (see `apps/desktop/README.md`). The runtime is copied, not linked: after
a change to the daemon or the Shell, run the root build and `node scripts/build-skill.mjs` again before
`npm run build` in `apps/desktop`, or the tests run the old daemon. A test that leaves a tab with unsaved work quits
with `app.quit({ force: true })` (the app would otherwise ask).

`npm run package` makes a folder-form macOS arm64 `.app` in `apps/desktop/dist/` (ignored by git) with
`@electron/packager`: the build's `out/` in `app.asar` (with `ElectronAsarIntegrity`), the runtime in
`Contents/Resources/runtime`, the type icons of installed artifact apps in `Contents/Resources/app-icons/`,
the app icon (drawn by `scripts/placeholder-icon.ts`), stable bundle id (`dev.openartifact.desktop`), Electron's fuses as they
are (`RunAsNode` on), signed ad hoc on this computer. `package:release` instead signs nested code with Developer ID,
hardened runtime and timestamps, notarizes/staples the app before archiving, verifies the extracted ZIP, and separately
signs/notarizes/staples the DMG; both pass Gatekeeper. Release packaging also writes the static Squirrel feed
`open-artifacts-updates-darwin-arm64.json` from the final ZIP (GitHub URL, version, size, SHA-256), and, for apps of
before the rename (Open Artifact 0.19.x), the same ZIP as `Open-Artifact-<version>-darwin-arm64.zip` with the feed they
read, `desktop-updates-darwin-arm64.json` (`LEGACY_UPDATE_BRIDGE` in `src/legacy.ts`; see `apps/desktop/RELEASING.md`).
Both also make the app's code alone (`scripts/build-code-pack.ts`): a local build a bundle signed ad hoc and its ZIP in
`dist/code/`, a release `Open-Artifacts-<version>-darwin-arm64-code.zip`, signed with the app's Developer ID, and the manifest
`open-artifacts-desktop-darwin-arm64.json`, written last. The app starts at `out/boot.mjs`, which runs its own code or a newer
pack ([code packs](../../apps/desktop/RELEASING.md#code-packs)).
Only release packages set
`desktopUpdates: true`; the signed macOS app checks GitHub desktop releases and uses Electron's native updater.
Development, local ad hoc and test builds never check or install. Packaged, the app
with no arguments uses the person's own home and port, so `test/packaged/` only starts it with `--home`, a port other
than 4800, `--test-mode` and a throwaway `HOME`, and checks first that it then uses those folders only. A package
declares no URL scheme; `OA_DESKTOP_URL_SCHEME=1 npm run package` adds `open-artifacts://` (and `open-artifact://`, of
before the rename) to its `Info.plist`
(`scripts/info-plist.ts`; checked by the unit tests, never built by them), and nothing registers it.
`test/packaged/installed-apps.test.ts`, `installed-apps-names.test.ts`, `installed-apps-manage.test.ts` and
`installed-apps-daemon.test.ts` install artifacts as apps from that package into the throwaway `HOME`'s
`Applications/` and start them only by their executable, with `--test-mode` and a port other than 4800
(`launchArtifactApp`). Test mode never opens a package and never uses the Trash (an uninstalled test package, checked
to be the record's, is removed). macOS keeps each started app's preferences in the account's own
`~/Library/Preferences` whatever `HOME` or `CFFIXED_USER_HOME` say (`cfprefsd` writes them), so the tests run
`defaults delete <bundle id>` for the exact ids they started (an uninstall does too), which clears the keys; an empty
`<bundle id>.plist` is still left there for each generated app a run started. An uninstall in test mode removes a
preferences file only inside the test's own `HOME` (the manage test plants one there and starts its desktop app with
`CFFIXED_USER_HOME` set to that `HOME`); a file in the account's own folder is left and logged. Run `npm run package` before `npm run test:packaged`, never at the same time.

Desktop owns its TypeScript 5.9 compiler and Electron, Node, React and Chrome DevTools Protocol types. Its strict
`tsconfig.json` covers `src/`, `renderer/`, `scripts/`, `test/` (including packaged tests) and `build.ts`; root
`npm run typecheck` does not include it. Run `npm run check` in `apps/desktop` for its typecheck and development
tests. Node 22.18+ runs the erasable TypeScript scripts/tests directly; esbuild emits Electron’s ESM main process,
CommonJS sandbox preloads and browser JavaScript into `out/`. See the bilingual
`apps/desktop/DEVELOPMENT.md` / `DEVELOPMENT.zh-CN.md` for the shared bridge and IPC contracts.

Desktop `package.json` and its lockfile now share the runtime version. The separate `desktop-v<version>` tag triggers
`.github/workflows/desktop-release.yml`. Its Linux `plan` job validates the selected commit, ancestry, versions and
changelog once and pins the commit for every checkout. For a package or publication, five native jobs can run at
once. Three run development tests without signing credentials (macOS desktop, macOS launcher, Windows desktop).
Two typecheck Desktop, build packages and test the packaged apps. Only the arm64 macOS packaging job uses
the `macos-release` Environment restricted to `main` and desktop tags. Windows uses `windows-latest` without secrets. Manual modes are
`validate` (default, private-key signing probe and Apple access), `package` (signed/notarized macOS candidate and the
Windows candidate only), and `publish` (existing tag required, checked against package/lock/runtime and
`origin/main`). Only the credential step receives Apple secrets; it uses an ephemeral keychain cleaned with `always()`.

For faster signing, start the [isolated Mac](../../apps/desktop/RELEASING.md#isolated-signing-mac) for the SHA
on main just before the two tags or a rehearsal. The online VM offers one random label for 180 seconds.
The plan needs both this offer and a matching recovery job. Otherwise it uses GitHub's arm64 `macos-15`.
The Ubuntu guard runs trusted default-branch code with Actions write permission and no Apple environment. After
90 seconds of unclaimed queueing it cancels the first attempt, checks again for a runner or a failure, then
requests a retry of interrupted jobs. GitHub cancels at workflow scope, so other unfinished checks may restart.
Every retry uses hosted signing. Once any runner starts signing, normal failure handling applies. Both native
candidates and all publication gates stay in the original release run.
Exercise the routing and release gates with `node --test scripts/mac-signer.test.mjs scripts/release-checks.test.mjs`.

For the manual 0.27.0 publish from main, Windows runs the full development checks with two corrected test files
from `e49bfe2e8f`. For the manual 0.28.0 publish from main, macOS runs the full development checks with the pinned
startup timeout fix in `apps/desktop/test/dev-runner.test.ts`. Both fixes apply only in the respective test checkout.
For the manual 0.31.1 publish from main, both jobs use `55c7f809` only for Desktop typechecking. Its parent must
be the tag commit and its only change must be in `apps/desktop/src/library.ts`. Both restore the original file before
packaging. Development tests run on the original tag.

Each system runs all parts of desktop `check` and `test:packaged`. Keep the launcher test separate on macOS because
it changes source fixtures and rebuilds the runtime twice. Each machine runs Electron tests serially. Both Windows
jobs set the screen to 1920x1080 so the app's 1280x820 window fits. The Windows build runs `package:release`
there (`scripts/windows-distribution.ts`): the packaged x64 folder as a portable ZIP (Windows' own `tar.exe`) and a
Squirrel.Windows installer (`electron-winstaller`), unsigned, with checksums and `release-win32-x64.json`. The
workflow stores the already compressed candidates with artifact compression level zero. The publisher waits for
all three test jobs and both package jobs. It receives only the public files (macOS: ZIP, DMG, code ZIP, three checksums, release report, manifest, update feed; Windows:
installer, ZIP, two checksums, report), validates the feed and the manifest against the signed files and the Windows report against the
tag's commit and leaves GitHub Latest and npm releases alone. It compares existing files before uploading missing
ones in a batch, downloads the full set for verification, then checks up to four anonymous downloads at a time.
Each check reads fresh files and compares the SHA-256 of every asset. Both candidates are in the draft before it is made public, since a
published release takes no new asset. Retry only the failed publisher to reuse its original candidates. Details and
secret names: `apps/desktop/RELEASING.md` / `RELEASING.zh-CN.md`.

`test/update-plan.test.ts` covers what an update is made of, the version shown and when the person is told.
`test/app-update.test.ts` drives the one update over a made-up GitHub, registry and installers: finding the release, the parts
and their order, the once-a-day notice, the wait for a runtime, retry, finishing with a restart of the app or of the service
alone, and disabled builds, without networking or installing. `test/one-update.test.ts` does the same in the real app with a
fake registry whose runtimes run.
`test/app-update-download.test.ts` checks real byte counting, SHA-256/size rejection, cancellation/partial-file cleanup
and the private native handoff server's routes and shutdown.
`test/release.test.ts` rejects an update feed or a manifest that differs from the signed candidate. `test/code-pack.test.ts`
covers which code a start runs, the state file, what is refused when a pack is put in place, and the two ids, and
`test/packaged/code-pack.test.ts` the same with real starts of the packaged app: a good pack, a changed one, one that throws,
one that never comes up, one for another app, a second start and an artifact installed as an app. After
`package:release` the packs signed ad hoc there must be refused, so only the cases of a release build run. `test/settings-dialog.test.ts`
checks the separate desktop-update controls, saved preferences and test-mode refusal through real Electron IPC.

### Website

The public website (open-artifacts.ai) is maintained outside this repository and is deployed separately after a
release. Its documentation pages are rendered from `docs/` (EN and zh-CN), so a relative link in a doc has to point
at a file that exists in this repository.

## Releasing

`node scripts/build-npm.mjs` stages publishable packages into `dist/npm/`: the `@openartifactsai/*` libraries, `@openartifactsai/cli`, `@openartifactsai/media-providers` (`dist/media-providers/` as `npm run build` made it: one bundled file, no dependencies; it must have the daemon's version, since a command-line daemon downloads exactly its own version into `~/.cache/open-artifacts/media/<version>/` the first time a provider source runs, checked against the registry's sha512), `dsh-open-artifacts`, `pi-open-artifacts` (copied from `plugins/pi` as it is: Pi loads its TypeScript directly), `omp-open-artifacts` (copied from `plugins/omp` as it is: OMP loads its TypeScript too, and scans its `skills/` folder as an extension package) and `opencode-open-artifacts` (copied from `plugins/opencode` as it is: OpenCode 2 runs the server TypeScript under its built-in Bun. Staging checks the Desktop plugin files in `gui/`). The last three must have the release's version (the build stops otherwise), and each of their dependencies is pinned to it. `opencode-open-artifacts` came after the rename: it has no bridge under an old name and nothing to deprecate. `@openartifactsai/library-page` is private and not staged: the DSH plugin bundles it into its `lib/client.js` and Open Artifacts Desktop into its window page; publish it when a host outside this repository needs it.
`@openartifactsai/cli` is the skill folder: its `files` are `scripts/`, `vendor/`, `reference/` (the skill's guides, `new-template.md` and `new-type.md`) and `SKILL.md`.
Every runtime folder built here (the skill folder, so `@openartifactsai/cli` and every plugin; the DSH plugin folder; the
single executable's runtime; Desktop's runtime) also answers to the names it had before the rename, for the harness-kit
and daemon of 0.22 that still run inside plugins installed then: `scripts/open-artifact.mjs` (tracked in the skill) and
`vendor/open-artifact.mjs` (written by `writeLegacyBundle`) run the new entry and bundle, and `package.json` /
`vendor/runtime.json` carry `openArtifact.protocols` beside `openArtifacts.protocols`. `scripts/legacy-runtime.mjs` holds
these and the npm names below; the runtime names themselves are `LEGACY_RUNTIME` in `packages/harness-kit/src/runtimes.ts`.
`node scripts/build-npm.mjs --legacy` stages the bridge packages into `dist/npm-legacy/`: the same code once more under
the old names, `@open-artifact/cli` (whose only command is `open-artifact`; the new package has only `open-artifacts`,
so both install globally side by side), `dsh-open-artifact`, `pi-open-artifact` and `omp-open-artifact`, each with a
README that says where it moved. A 0.22 runtime installs `@open-artifact/cli` as an update, and from there updates from
`@openartifactsai/cli`. `--out <dir>` stages either set somewhere else, and `--only cli,…` only some folders of the first (the tests use both).
The libraries are compiled with `tsc` (`rewriteRelativeImportExtensions`, which fixes `./x.ts` imports in the emitted JavaScript only); the script then rewrites relative `.ts`/`.tsx`/`.mts`/`.cts` specifiers in every staged `.d.ts` (compiled or authored) to `.js`/`.js`/`.mjs`/`.cjs` (`scripts/declaration-specifiers.mjs`, tested by `scripts/declaration-specifiers.test.mjs`) and fails the build if one is left.

1. **Bump versions in lockstep**: run `node scripts/bump-version.mjs x.y.z` (`--dry-run` only lists the files). One version is shared by every `@openartifactsai/*` package and what they ask of each other, every plugin's `package.json` and manifest (`plugins/hermes/plugin.yaml` and the `generated-by` line of omp's `SKILL.md` included), the marketplace manifests, the 9 built-in types' `artifact-type.json`, Open Artifacts Desktop, `deploy/cloudflare` and the three lockfiles. The script finds them by the patterns in `PLACES` among the files git knows (new ones not yet added included), works every file out before it writes the first, refuses a version older than the one here, and accepts the same one again to mend places that differ. It changes nothing else: not `CHANGELOG.md`, no commit, no tag, and not a type's `formatVersion` ([artifact types](artifact-types.md#version-formatversion-and-entry-what-integrators-see)). At the end it names the files that still mention the old version; most are fixtures and history, so look through them. `--check [x.y.z]` exits with 1 and names each place that differs, `--list` prints the places. `scripts/bump-version.test.mjs` (in `npm test`) fails when the repository has more than one version, or when a manifest that keeps it is in no pattern. The Doubao Work, MiniMax Code and Gemini launchers download exactly the version of `packages/daemon/package.json`.
2. **Gather commits**: run `node scripts/changelog.mjs` (lists commits since last `v*` tag; pass `<from> <to>` for a custom range).
3. **Update `CHANGELOG.md`**: add `## [x.y.z] - YYYY-MM-DD` at the top with a one-line summary and user-facing `### Added`, `### Changed`, `### Fixed` (and `### Removed` when applicable) sections. Merge related commits; omit release bookkeeping and purely internal refactors. Add the compare link at the bottom:
   `[x.y.z]: https://github.com/openartifactsai/open-artifacts/compare/v<prev>...vx.y.z`
   From 0.14.0, when a file in `INTEGRATOR_PATHS` (`scripts/changelog.mjs`: `packages/protocol/src/{harness,wake,shell}.ts`, `packages/harness-kit/src/`, `packages/daemon/harnesses/`, `packages/daemon/src/stdio-bridge.ts`) changed since the previous tag, the entry also needs `### Integrators` saying what changed for apps built on the Harness API or the kit (or that nothing they use did).
4. **Verify changelog**: `node scripts/changelog.mjs --check x.y.z` (it fails a release that needs `### Integrators` and lacks it, naming the files; in a shallow clone it skips that rule with a warning). The Publish to npm workflow checks out with `fetch-depth: 0`, so there the rule is always checked.
5. **Commit, tag, and push**: push the release commit to `main`, then immediately push both tags on that same commit with `git push --atomic origin vx.y.z desktop-vx.y.z`. Both builds start while CI runs. Desktop is part of a release only when `node scripts/desktop-changed.mjs` says so (step 6); otherwise push `vx.y.z` alone. `desktop-vx.y.z` starts `.github/workflows/desktop-release.yml` (step 6), which refuses a commit that is not on `origin/main`. `.github/workflows/publish-npm.yml` validates the changelog entry, publishes new versions to npm via trusted publishing, attaches one `open-artifacts-<app>.zip` per plugin built by `bash scripts/package-plugins.sh` (Doubao Work and Grok Bot keep their ready-made ZIPs; Doubao Work's is uploaded only after npm publish, since its launcher downloads that version of `@openartifactsai/cli`, which Grok Bot's skill runs with npx too; Doubao Work has no plugin repository) to the GitHub Release, uses the changelog entry as release notes, asks npmmirror to copy each package at once (step "Sync npmmirror": `node scripts/publish-npm.mjs --sync-mirror`, one `PUT https://registry-direct.npmmirror.com/-/package/<url-encoded name>/syncs` per package `build-npm.mjs --names` lists, 20 s each; best effort: a refusal or timeout is a warning, the script exits 0 and the step has `continue-on-error`, since npmmirror copies on its own schedule anyway; it matters because many in China, Doubao Work's own npm included, install from npmmirror, and `npx @openartifactsai/cli@latest` there sees a release only once it is copied), and commits each agent plugin's build (`dist/plugins/<name>/`) to that plugin's own repository and tags it `vx.y.z` via `node scripts/publish-plugin-repo.mjs --all --skip-unauthenticated` (the table `PLUGIN_REPOS` in that script: `antigravity` → `openartifactsai/open-artifacts-agy`, `grok` → `-grok`, which is what the Grok plugin marketplace lists, `claude-code` → `-claude-code`, `codex` → `-codex`, `copilot` → `-copilot`, `cursor` → `-cursor`, `devin` → `-devin`, `zcode` → `-zcode`, `hermes` → `-hermes`, `workbuddy` → `-workbuddy`; Kimi Work's plugin has none, since Kimi Work does not check a plugin installed from GitHub for updates: it is in `open-artifacts-kimi.zip` and the skill's `vendor/agent-plugins/kimi/`; nor has MiniMax Code's, since MiniMax Code imports a plugin from GitHub as a copy of one commit and never updates it: it is in `open-artifacts-minimax.zip` and `vendor/agent-plugins/minimax/`, which `agents install minimax` copies; a repository is synced when its `<APP>_DEPLOY_KEY` or `<APP>_REPO_TOKEN` secret, or the shared `PLUGIN_REPOS_TOKEN`, is configured, and skipped with a notice otherwise; `<APP>` is `ANTIGRAVITY`, `GROK_PLUGIN`, `CLAUDE_CODE_PLUGIN`, `CODEX_PLUGIN`, `COPILOT_PLUGIN`, `CURSOR_PLUGIN`, `DEVIN_PLUGIN`, `ZCODE_PLUGIN`, `HERMES_PLUGIN`, `WORKBUDDY_PLUGIN`; one repository that fails does not stop the others, and the step fails at the end; the script refuses a tag whose version is not the plugin's skill's `vendor/runtime.json` (`skills/open-artifacts/`, WorkBuddy's at the root) and JSON manifest; for Claude Code, Codex, the Copilot CLI and WorkBuddy (`.codebuddy-plugin/marketplace.json`) it also writes the app's marketplace catalog at the root with the plugin's source set to `./`), and—when the `ORCA_PLUGIN_DEPLOY_KEY` (or `ORCA_PLUGIN_REPO_TOKEN`) secret is configured—commits `dist/plugins/orca/` to `openartifactsai/open-artifacts-orca` and tags it `vx.y.z` via `scripts/publish-orca-repo.mjs` (Orca installs the newest `vX.Y.Z` tag there, for `orca plugin install openartifactsai/open-artifacts-orca`; the script refuses a tag whose version is not `plugins/orca/orca-plugin.json`'s), and—when the `SKILLS_DEPLOY_KEY` (or `SKILLS_REPO_TOKEN`) secret is configured—commits the built `skills/open-artifacts/` to `openartifactsai/open-artifacts-skills` (at `skills/open-artifacts/`, not the root: the Skills CLI's snapshot install keeps only `SKILL.md` of a root skill; `skills/README.md` becomes the repository's README) and tags it `vx.y.z` via `scripts/publish-skills-repo.mjs` (for `npx skills add openartifactsai/open-artifacts-skills`; the script refuses a tag whose version is not the skill's `vendor/runtime.json`).
6. **Desktop**: `desktop-vx.y.z` builds, signs and notarizes the macOS app and DMG, builds the Windows installer and ZIP, and publishes them together as the GitHub release `desktop-vx.y.z` (`apps/desktop/RELEASING.md`). Nothing else tags Desktop. Whether a release needs it is the answer of `node scripts/desktop-changed.mjs`, which builds the app of the newest `desktop-v*` tag and of `HEAD` and compares what is around the code (`shell`), the code (`codeId`) and the source files that make the difference, split into the app's own and those the runtime has too. Without a Desktop release, the newest Desktop keeps its version and gets the new runtime from npm; Desktop through 0.43.4 updates only as a whole, so a forgotten `desktop-v` tag left it on the previous version (0.24.0 to 0.26.0 were released that way, all but 0.25.1). A Desktop release skipped by mistake is published from its existing tag with `gh workflow run desktop-release.yml --ref main -f mode=publish -f tag=desktop-vx.y.z`.
7. **Done when the workflow of every tag you pushed has passed**: `gh run list --workflow publish-npm.yml -L 1` and `gh run list --workflow desktop-release.yml -L 1` show `success` for `vx.y.z` and, when Desktop is part of the release, `desktop-vx.y.z`, and `gh release view desktop-vx.y.z` lists the DMG and the `-win32-x64-setup.exe`. The website is not part of the release: it is maintained outside this repository and is deployed separately after a release.
8. **0.23.0 only, the old names**: once the workflow has published the 0.23.0 packages under the new names (each new name claimed first with `--claim`, below), run from a computer, signed in to npm as a maintainer of the old packages: `node scripts/build-npm.mjs --legacy`, `node scripts/publish-npm.mjs --legacy --dry-run`, then `node scripts/publish-npm.mjs --legacy`, then `node scripts/publish-npm.mjs --deprecate-legacy --dry-run` and `node scripts/publish-npm.mjs --deprecate-legacy`. The workflow does neither: npm trusts it for the new names only (the old ones trusted the old repository's workflow), and `npm deprecate` needs a signed-in maintainer. `--legacy` refuses a version other than 0.23.0 and a bridge whose new dependencies npm does not have yet (the dry run lists both). `--deprecate-legacy` marks every old name, the `@open-artifact/*` libraries included, deprecated with a message naming its new package; `@open-artifact/cli` only below 0.23.0, because a 0.22 daemon never installs a deprecated version as an update and the bridge is how it reaches the new name. Later releases publish the new names only.

### What a runtime update reads

A release's `@openartifactsai/cli` says in its package.json (`openArtifacts`) what a daemon reads from the registry
before it downloads anything:

- `content`, the digest of the package's files (`packages/daemon/src/runtime-content.ts`), and `size`, about how many
  bytes its tarball is. `build-npm.mjs` writes both from what `npm pack` makes of the staged folder, so nothing may
  change in `dist/npm/cli/` afterwards.
- `deltas`, about how many bytes the delta from each of the last five releases is. `node scripts/build-deltas.mjs`
  makes them after `build-npm.mjs`, in `dist/npm-deltas/<from>/`: it downloads those releases from npm (sha512 checked,
  nothing installed or run), tries each delta with the daemon's own code, and writes the sizes and then the new
  `content` into the package.json. Its header says why the order is this one. It takes a minute or two.
- `importantSince` and `requires.desktop`, the marks a maintainer sets in `scripts/release-marks.json` before the
  release is tagged. `importantSince` is the version nobody should stay below (a security fix, lost data): everyone with
  an older runtime is told the update is important. `minDesktop` is the oldest Open Artifacts Desktop that works with
  this runtime: Desktop offers the runtime only together with that app, and other apps only say so. Each is `null` or a stable version up to the release; anything else stops `build-npm.mjs`. A mark stays
  for the releases after it, so leave it until a later one takes its place.

`publish-npm.mjs` publishes the deltas last, as versions `<to>-from.<from>` of `@openartifactsai/cli-delta` under the
dist-tag `delta`. Updates take the whole package where a delta is missing, so nothing about the deltas stops a release:
the step that makes them may fail, and one that cannot be published is a warning. A pre-release gets none.

**Once, before the first release that should have deltas:** a maintainer runs `node scripts/publish-npm.mjs --claim`
after `npm ci` and a staged `dist/npm/`. npm trusts a workflow only for a package it has. For this package the command
makes and publishes the delta between the two newest releases on npm, since a version can never be replaced and a staged
one is of a build that is not out. npm points `latest` at that first version whatever the tag; nothing reads it, and it
does no harm. Until the package is claimed, `build-deltas.mjs` makes and lists none and warns with that command: a size
listed for a delta nobody can download would promise people a small update. Name `@openartifactsai/cli-delta` after
`--claim` to finish a trust step that failed.

### Parallel release checks

Both publishers verify that their tag points to the checked-out commit on `origin/main`.
`scripts/release-checks.mjs` requires successful main push runs of `ci.yml` and `ci-windows.yml` for that commit.
Stable and prerelease npm packages can ship as soon as those checks pass and the npm candidate is verified.
Desktop also verifies the npm tag and the npm build's candidate upload. Each publisher uses only its own files.
To ship npm first, push the npm tag immediately and push the Desktop tag at the same commit after npm succeeds.

The wait polls every 20 seconds for up to one hour. A failed or cancelled prerequisite blocks publication.
Rerun failed CI jobs on their original push runs, then retry each failed tag run with
`gh run rerun <run-id> --failed`. This preserves successful native candidates. If code changes are needed,
choose a new version and keep the original tags. For a rehearsal, dispatch `publish-npm.yml` with
`dry-run=true` and `desktop-release.yml` with `mode=package` on main. These build without the tag barrier
or any publication. Manual Desktop retries through 0.40.5 use the checks that existed on those tags.

### What can publish

`publish-npm.yml` has two jobs, so that no code from npm runs where something can be published:

- `build` installs the dependencies (`npm ci --ignore-scripts`: none of their install scripts runs) and builds with
  `contents: read` and no secret. It makes the deltas there too. It packs what is released (`dist/npm`, `dist/npm-deltas`, `dist/plugins`, the plugin ZIPs and
  `skills/open-artifacts`) into the `release-candidate` artifact and answers its sha256.
- `publish` has the rights (npm's trusted publishing, the GitHub release, the plugin repositories' deploy keys) and
  installs nothing. It takes this run's candidate, checks the sha256, waits for the checks above, and publishes. The
  scripts it runs use only Node. Packages are published with `--ignore-scripts`.

`scripts/release-checks.test.mjs` fails when a job of a publishing workflow both installs dependencies and may publish.
A retry (`gh run rerun <run-id> --failed`) keeps the candidate of the build that passed.

`publish` runs in the GitHub environment `npm-release`. GitHub makes it on the first run, without any protection.
In the repository's settings, a maintainer adds the required reviewers and limits it to `v*` tags and `main`. Then
move the plugin repositories' deploy keys from the repository's secrets to the environment's, and name the environment
in each package's trusted publisher on npmjs.com, so that no other workflow or branch can use either.

Local/first-time helpers:
- `node scripts/publish-npm.mjs --dry-run` — preview local npm publishing.
- `node scripts/publish-npm.mjs --sync-mirror [--dry-run]` — ask npmmirror to copy every package now (step 5; `--dry-run` prints the requests and sends none). Run it by hand when the workflow's step failed, or to hurry a mirror that lags.
- `node scripts/publish-npm.mjs --claim` — claim a brand-new npm package and register the GitHub Actions workflow as its trusted publisher. `opencode-open-artifacts` needs it once, before the first release that stages it, and so does `@openartifactsai/media-providers`. `@openartifactsai/cli-delta` needs it once before releases have deltas ([above](#what-a-runtime-update-reads)).
- A pre-release version (`0.23.0-rc.0`) is published under the `next` dist-tag (npm 11 refuses a pre-release with no tag), so `latest` stays on the last release. The one exception is a package npm doesn't have yet: npm points `latest` at its first version whatever the tag, until a release moves it. Claiming the new names with a pre-release (`--claim` on a pre-release staging) sets their trusted publisher before the release itself.
- `node scripts/build-npm.mjs --legacy [--out <dir>]` — stage the bridge packages under the old names in `dist/npm-legacy/` (step 7).
- `node scripts/publish-npm.mjs --legacy [--dry-run]` — publish the staged bridge packages from this computer (step 7; refused on CI).
- `node scripts/publish-npm.mjs --deprecate-legacy [--dry-run]` — deprecate the old names, each pointing at its new package (step 7; `--dry-run` prints the `npm deprecate` calls).
- `node scripts/publish-plugin-repo.mjs <name> [--build] [--dry-run]` — commit `dist/plugins/<name>/` to that plugin's own repository (`claude-code`, `codex`, `copilot`, `cursor`, `devin`, `zcode`, `hermes`, `antigravity`, `grok`, `workbuddy`) and push the `v<version>` tag from this computer (`--dry-run` says how many paths would change and pushes nothing); `--all` does every one. A new plugin repository is a row in the script's `PLUGIN_REPOS`, an empty public repository, a write-enabled deploy key on it, and that key as the `<APP>_DEPLOY_KEY` secret here (plus the two `env` lines in `publish-npm.yml`). Tested by `scripts/publish-plugin-repo.test.mjs` against local bare repositories.
- `node scripts/publish-orca-repo.mjs [--build] [--dry-run]` — commit `dist/plugins/orca/` to `openartifactsai/open-artifacts-orca` and push the `v<version>` tag from this computer (`--dry-run` lists the changes and pushes nothing).
- `node scripts/publish-skills-repo.mjs [--build] [--dry-run]` — commit the built `skills/open-artifacts/` to `openartifactsai/open-artifacts-skills` and push the `v<version>` tag from this computer (`--dry-run` lists the changes and pushes nothing).
