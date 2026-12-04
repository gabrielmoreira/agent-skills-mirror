# Build, test, and release reference

Load this reference when building packages/plugins/WASM, running tests, or preparing an npm / GitHub release.

## Prerequisites

- **Node.js 22.18+** (workspace uses native TypeScript stripping for tests/scripts and Node's built-in `node:test`).
- **Rust toolchain** (only when editing `crates/`): `cargo`, `wasm32-unknown-unknown` target, `wasm-bindgen`, `wasm-opt`.
- **Chrome / Chromium** (for browser checks in `npm run e2e` and Motion `stills`).

## Build pipeline

```bash
npm ci                         # Install workspace dependencies
npm run build                  # Full build: cli, support, editors, types, shell, frame, dsh
node scripts/build-skill.mjs   # The skill (skills/open-artifact/) and its OMP rendering (plugins/omp/skills/)
node scripts/build-plugins.mjs # Build unified skill + dist/plugins/<name>/ + marketplace manifests
```

`scripts/build.mjs` keeps existing editor outputs in place while rebuilding each editor (cleaning only unknown folders under `dist/server/editors/`) and verifies every server-backed type in `dist/server/` at the end of a full build. `scripts/vendor-types.mjs`, `scripts/build-skill.mjs`, `scripts/build-plugins.mjs`, `scripts/build-npm.mjs`, `scripts/build-sea.mjs`, `plugins/dsh/scripts/build.mjs`, and `apps/desktop/scripts/build-runtime.ts` all fail fast if any built-in editor (`editors/<type>/index.html`) or required runtime file is missing, so partial or concurrent builds cannot produce broken skills, plugins, npm packages, or desktop runtimes.

### Partial builds

- `node scripts/build.mjs --only <part>` where `<part>` is one of:
  - `cli` — bundles `dist/server/cli.mjs` (type server + standalone CLI)
  - `support` — bundles `dist/server/support.js` (`.dc.html` runtime)
  - `editors` — runs Vite builds for all 8 editors in `packages/*-editor` (each in its own process)
  - `types` — copies `dist/server/` into every `artifact-types/<type>/scripts/`
  - `shell` — builds `dist/daemon/shell/` and `dist/daemon/home/` (the home page and, in `home/library/`, the library page MCP Apps views frame)
  - `frame` — builds `dist/daemon/frame-host/`; its `client/` holds `runtime.js`, `shell.js` and `imports.js`, plus `sample.js`, `mcp.js` and `mcp-shell.js`, which a page loads only on its first `use("sample")` or `use("mcp")`
  - `dsh` — builds `plugins/dsh/` (`lib/`, the vendored daemon in `vendor/`, and the launcher `scripts/open-artifact.mjs` that makes the folder a runtime folder); `lib/client.js` bundles the library page from `packages/library-page`, with React left to DSH's loader
  - `sea` — the single executable `dist/sea/open-artifact-<platform>-<arch>` for this platform (`scripts/build-sea.mjs`; `--node <file>` or `OPEN_ARTIFACT_SEA_NODE` picks the Node to embed, an official build of Node 25.5+). Never part of the full build; needs `npm run build` and `node scripts/build-skill.mjs` first.
- `node scripts/build-plugins.mjs --only <app>` — builds one plugin (`claude-code`, `codex`, `cursor`, `copilot`, `antigravity`, `grok`, `zcode`, `chatgpt`, `orca`). Pass `--no-skill` to reuse an already-built skill. `orca` carries no skill: its worker is bundled to `dist/main.mjs`.
- `node scripts/build-wasm.mjs` — compiles Rust crates under `crates/` and updates committed output under `packages/wasm-*/generated/`.

## Testing & verification

```bash
npm run typecheck                     # tsc -p tsconfig.json
npm test                              # node --test across packages/*, plugins/dsh, plugins/pi, plugins/omp, plugins/hermes, plugins/zcode, plugins/orca, examples/host-plugins, examples/harness-node, examples/harness-stdio, scripts
npm run check                         # typecheck + unit tests
npm run e2e                           # Full E2E suite (requires npm run build first)
npm run e2e -- --only slides,docs     # Run selected E2E suites
npm run e2e -- --no-browser           # Skip Chrome DevTools checks (E2E_BROWSER=0)
npm run e2e -- --keep                 # Keep temp artifact directories and print their paths
npm run e2e -- --concurrency 4        # Suites at once (default: half the cores, 2 to 8; longest suites start first)
npm run e2e -- --only harness-compat  # Agent-app hosts built from examples/harness-node against a real daemon
npm run e2e -- --only type-packages   # Two daemons in two temporary homes: pack on one, install and open on the other, import back
npm run e2e -- --only page-sample,page-sample-harness,page-sample-usage,sheets-sample,page-mcp,host-sample   # Model calls and connectors: fake model endpoints and fake apps, no real model
npm run test:sea                      # Build and run the single executable with no node on PATH (not in npm test or e2e)
```

The Orca plugin's panel tests (`plugins/orca/test/panel.test.tsx`) need Orca installed and run under its own runner,
`orca plugin test plugins/orca`; they are not in `npm test`.

`examples/harness-node` and `examples/harness-stdio` (Python; skipped without `python3`) run against a real daemon in a
temporary home as part of `npm test`. `open-artifact doctor --harness <name> --session <id> --json` is the conformance
run an agent app can put in its own CI (`docs/integrating/testing.md`).

`npm test` preloads `scripts/test-env.mjs` (`node --import`), which points `OPEN_ARTIFACT_HOME_WORKSPACE` at a temporary
folder, and `e2e/run.mjs` does the same for the suites: a test that makes an artifact without naming a folder never
writes into the real `~/OpenArtifact`. Running one test file by hand, pass the same flag
(`node --import ./scripts/test-env.mjs --test <file>`), or use `packages/daemon/test/helpers.ts`, which sets it too.

Both also point `OPEN_ARTIFACT_APP_HOME` at an empty temporary folder (unless it is set): the home folder `~/` stands
for in a profile's `nudge` and `start` (`appHome` in `packages/daemon/src/nudge.ts`; default: the person's home), where
agent apps keep their programs and the files they write while they run. A daemon under test therefore never offers,
wakes or starts a session of an agent app it would find there, such as an Antigravity that happens to be running on the
machine (its hub file is looked for under `~/.gemini`). A command a profile names by an absolute path or on `PATH`
(Codex's `nudge`) is not looked for under it. `helpers.ts` does not set this one, so pass the preload when running a
daemon test file by hand.

The Check workflow (`.github/workflows/ci.yml`) runs `npm ci`, `npm run build` and `npm run check` on Node 24 (the
release workflows' version), on Ubuntu, for every pull request and every push to
`main`. Check (Windows) (`.github/workflows/ci-windows.yml`) runs the same steps on Windows. It is a workflow of its
own, with its own concurrency group, so a slow or stuck run there never keeps the next Check run waiting; a new push
replaces its run in progress, and a run is stopped after 20 minutes. Its job checks out with LF line endings. Neither
workflow runs the E2E suites, which need Chrome; run those yourself for the types a change touches.

Website (`.github/workflows/website.yml`) runs for the same pull requests and pushes: the root `npm ci` and
`npm run build`, the website's own installs, the playground's typecheck, `node website/build.mjs` and
`cd website && npm run verify` in the runner's Chrome. A failed run keeps the demos' screenshots as the
`website-screenshots` artifact. The release workflow calls it to deploy the site (see [Releasing](#releasing)).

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
- **The room in Node.** The room's SQLite file system uses POSIX paths, as in workerd. The product room host suite
  loads hosted code with POSIX path handling on every platform. The standalone room suite is skipped on Windows.

E2E tests copy built `artifact-types/` folders into isolated temporary directories outside the repo and drive them with Node's WebSocket client over Chrome DevTools Protocol (see `e2e/README.md`).

### Desktop app

From the root, `npm run desktop` (`scripts/dev-desktop.mjs`) installs missing dependencies/Electron, always builds
the root runtime and skill plus Desktop, then serves the renderer through loopback Vite with React Fast Refresh and
CSS hot updates. Main/preload changes rebuild and restart Electron; runtime inputs also rebuild, stop the dedicated
daemon and copy the runtime before restarting, so same-version source changes take effect. Defaults: gitignored
`.desktop-dev/`, daemon port 4890, new artifacts in `<home>-workspace/` (guarded runs pass
`OPEN_ARTIFACT_HOME_WORKSPACE`); override with `--home` / `--port`. Agents use the default home's daemon, so a
take-over prompt copied from this run does not reach them (the agent is told so); use `--shared-home` to try that. `--shared-home` runs on the default home and the
daemon the person's agents use instead (`profile.sharedHome`): no runtime handed to the kit (that daemon is never
replaced, and the checkout's runtime is never registered there), no `stopDaemon`, no `runtime.pin`, runtime
updates left on, and runtime changes after the first build rebuild Desktop only (`sharedRuntimeChange`). A per-profile launcher lock prevents two watchers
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
npm run package                                 # build, then scripts/package.ts → dist/Open Artifact-darwin-arm64/Open Artifact.app
npm run package:release                         # Developer ID + notarization → dist/release/ ZIP, DMG, checksums, report
npm run test:release                            # release validation tests; no Apple credentials needed
npm run test:packaged                           # test/packaged/: the packaged app's checks (package first)
```

`scripts/build-runtime.ts` copies `skills/open-artifact` (`scripts/`, `vendor/`, `reference/`, `SKILL.md`) into
`resources/runtime` with a `package.json` naming the CLI version, and refuses a skill that is not built or whose version
differs from `packages/daemon`. The tests run with no `node` on PATH, a throwaway `HOME`/`OPEN_ARTIFACT_HOME`, a free
port other than 4800, the window hidden (`--test-mode`), and drive the app over its DevTools port; each stops the
daemons it started by their `daemon.json` pid (see `apps/desktop/README.md`). The runtime is copied, not linked: after
a change to the daemon or the Shell, run the root build and `node scripts/build-skill.mjs` again before
`npm run build` in `apps/desktop`, or the tests run the old daemon. A test that leaves a tab with unsaved work quits
with `app.quit({ force: true })` (the app would otherwise ask).

`npm run package` makes a folder-form macOS arm64 `.app` in `apps/desktop/dist/` (ignored by git) with
`@electron/packager`: the build's `out/` in `app.asar` (with `ElectronAsarIntegrity`), the runtime in
`Contents/Resources/runtime`, the type icons of installed artifact apps in `Contents/Resources/app-icons/`, a
the app icon (drawn by `scripts/placeholder-icon.ts`), stable bundle id (`dev.openartifact.desktop`), Electron's fuses as they
are (`RunAsNode` on), signed ad hoc on this computer. `package:release` instead signs nested code with Developer ID,
hardened runtime and timestamps, notarizes/staples the app before archiving, verifies the extracted ZIP, and separately
signs/notarizes/staples the DMG; both pass Gatekeeper. Release packaging also writes the static Squirrel feed
`desktop-updates-darwin-arm64.json` from the final ZIP (GitHub URL, version, size, SHA-256). Only release packages set
`desktopUpdates: true`; the signed macOS app checks GitHub desktop releases and uses Electron's native updater.
Development, local ad hoc and test builds never check or install. Packaged, the app
with no arguments uses the person's own home and port, so `test/packaged/` only starts it with `--home`, a port other
than 4800, `--test-mode` and a throwaway `HOME`, and checks first that it then uses those folders only. A package
declares no URL scheme; `OA_DESKTOP_URL_SCHEME=1 npm run package` adds `open-artifact://` to its `Info.plist`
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
`.github/workflows/desktop-macos.yml` on native arm64 `macos-15`, with a `macos-release` Environment restricted to
`main` and desktop tags. Manual modes are `validate` (default, private-key signing probe and Apple access), `package`
(signed/notarized candidate only), and `publish` (existing tag required, checked against package/lock/runtime and
`origin/main`). Only the credential step receives Apple secrets; it uses an ephemeral keychain cleaned with `always()`.
The build runs desktop `check` and signed `test:packaged`; the publisher receives only the six public files
(ZIP, DMG, two checksums, release report, update feed), validates the feed against the signed ZIP,
verifies hashes before and after upload and anonymous public download, refuses changed existing assets, and leaves
GitHub Latest and npm releases alone. Retry only the failed publisher to reuse its original candidate. Details and
secret names: `apps/desktop/RELEASING.md` / `RELEASING.zh-CN.md`.

`test/app-update.test.ts` covers release filtering/pagination, metadata validation, automatic-check timing and
preferences, opt-in downloads, retry, install confirmation and disabled builds without networking or installing.
`test/app-update-download.test.ts` checks real byte counting, SHA-256/size rejection, cancellation/partial-file cleanup
and the private native handoff server's routes and shutdown. The sidebar shows an Update button beside Settings only
when an update exists; its window displays transferred/total bytes and supports cancel during remote transfer.
`test/release.test.ts` rejects an update feed that differs from the signed candidate. `test/settings-dialog.test.ts`
checks the separate desktop-update controls, saved preferences and test-mode refusal through real Electron IPC.

### Website

`website/` is the official website, outside the workspaces and `npm test`. `site/` (a plain Node build script) and
`playground/` (Vite) each have their own `package.json` and lockfile. The playground copies the editors and the
frame-host client that the root `npm run build` produced and bundles the Docs/Sheets engines with the root esbuild.
`node website/build.mjs` builds both into `website/dist/` (site at the root, playground under `playground/`; `SITE_BASE`,
`SITE_URL`); `cd website && npm run verify` checks every internal link, the home page's live stage (which frames the
demos and plays their replays) and the playground's headless-Chrome checks against it (`playground/scripts/verify.mjs`,
one file of checks per demo in `scripts/verify/`, each demo's replay included). The Website workflow runs both on every
pull request and push to `main`, and a release deploys the result to openartifact.net. See `website/README.md`.

## Releasing

`node scripts/build-npm.mjs` stages publishable packages into `dist/npm/`: the `@open-artifact/*` libraries, `@open-artifact/cli`, `dsh-open-artifact`, `pi-open-artifact` (copied from `plugins/pi` as it is: Pi loads its TypeScript directly) and `omp-open-artifact` (copied from `plugins/omp` as it is: OMP loads its TypeScript too, and scans its `skills/` folder as an extension package). `@open-artifact/library-page` is private and not staged: the DSH plugin bundles it into its `lib/client.js` and Open Artifact Desktop into its window page; publish it when a host outside this repository needs it.
`@open-artifact/cli` is the skill folder: its `files` are `scripts/`, `vendor/`, `reference/` (the skill's guides, such as `new-type.md`) and `SKILL.md`.
The libraries are compiled with `tsc` (`rewriteRelativeImportExtensions`, which fixes `./x.ts` imports in the emitted JavaScript only); the script then rewrites relative `.ts`/`.tsx`/`.mts`/`.cts` specifiers in every staged `.d.ts` (compiled or authored) to `.js`/`.js`/`.mjs`/`.cjs` (`scripts/declaration-specifiers.mjs`, tested by `scripts/declaration-specifiers.test.mjs`) and fails the build if one is left.

1. **Bump versions in lockstep**: every `@open-artifact/*` package, `plugins/dsh`, `plugins/pi`, `plugins/omp`, `plugins/hermes/plugin.yaml` (the plugin reads its version there; its test checks it against the release), every plugin manifest (`plugins/orca/orca-plugin.json` included), and marketplace manifests share one version.
2. **Gather commits**: run `node scripts/changelog.mjs` (lists commits since last `v*` tag; pass `<from> <to>` for a custom range).
3. **Update `CHANGELOG.md`**: add `## [x.y.z] - YYYY-MM-DD` at the top with a one-line summary and user-facing `### Added`, `### Changed`, `### Fixed` (and `### Removed` when applicable) sections. Merge related commits; omit release bookkeeping and purely internal refactors. Add the compare link at the bottom:
   `[x.y.z]: https://github.com/JimLiu/open-artifact/compare/v<prev>...vx.y.z`
   From 0.14.0, when a file in `INTEGRATOR_PATHS` (`scripts/changelog.mjs`: `packages/protocol/src/{harness,wake,shell}.ts`, `packages/harness-kit/src/`, `packages/daemon/harnesses/`, `packages/daemon/src/stdio-bridge.ts`) changed since the previous tag, the entry also needs `### Integrators` saying what changed for apps built on the Harness API or the kit (or that nothing they use did).
4. **Verify changelog**: `node scripts/changelog.mjs --check x.y.z` (it fails a release that needs `### Integrators` and lacks it, naming the files; in a shallow clone it skips that rule with a warning). The Publish to npm workflow checks out with `fetch-depth: 0`, so there the rule is always checked.
5. **Commit, tag, and push**: tag `vx.y.z` and push the tag. `.github/workflows/publish-npm.yml` validates the changelog entry, publishes new versions to npm via trusted publishing, attaches `open-artifact-plugins.zip` to the GitHub Release, uses the changelog entry as release notes, and—when the `ANTIGRAVITY_DEPLOY_KEY` (or `ANTIGRAVITY_REPO_TOKEN`) secret is configured—syncs `dist/plugins/antigravity/` to `JimLiu/open-artifact-agy` via `scripts/publish-antigravity-repo.mjs` (for `agy plugin install https://github.com/JimLiu/open-artifact-agy`), and—when the `GROK_PLUGIN_DEPLOY_KEY` (or `GROK_PLUGIN_REPO_TOKEN`) secret is configured—syncs `dist/plugins/grok/` to `JimLiu/open-artifact-grok` via `scripts/publish-grok-repo.mjs` (for `grok plugin install JimLiu/open-artifact-grok --trust`; that repository is what the Grok plugin marketplace lists), and—when the `ORCA_PLUGIN_DEPLOY_KEY` (or `ORCA_PLUGIN_REPO_TOKEN`) secret is configured—commits `dist/plugins/orca/` to `JimLiu/open-artifact-orca` and tags it `vx.y.z` via `scripts/publish-orca-repo.mjs` (Orca installs the newest `vX.Y.Z` tag there, for `orca plugin install JimLiu/open-artifact-orca`; the script refuses a tag whose version is not `plugins/orca/orca-plugin.json`'s), and—when the `SKILLS_DEPLOY_KEY` (or `SKILLS_REPO_TOKEN`) secret is configured—commits the built `skills/open-artifact/` to `JimLiu/open-artifact-skills` (at `skills/open-artifact/`, not the root: the Skills CLI's snapshot install keeps only `SKILL.md` of a root skill; `skills/README.md` becomes the repository's README) and tags it `vx.y.z` via `scripts/publish-skills-repo.mjs` (for `npx skills add JimLiu/open-artifact-skills`; the script refuses a tag whose version is not the skill's `vendor/runtime.json`).
6. **The website follows**: once the publish job has passed, the same run's `website` job (`.github/workflows/website.yml` with `deploy: true`) builds the tag, runs the website's checks and deploys it to openartifact.net with `wrangler deploy`. It needs the repository secret `CLOUDFLARE_API_TOKEN` (a Cloudflare API token that may deploy the Worker: the "Edit Cloudflare Workers" template) and fails without it. When the job fails, the packages are already published: fix the cause and re-run the failed job, or, when the fix is a new commit, deploy from a computer (see `website/README.md`).

Local/first-time helpers:
- `node scripts/publish-npm.mjs --dry-run` — preview local npm publishing.
- `node scripts/publish-npm.mjs --claim` — claim a brand-new npm package and register the GitHub Actions workflow as its trusted publisher.
- `node scripts/publish-antigravity-repo.mjs [--build] [--dry-run]` — sync `dist/plugins/antigravity/` to `JimLiu/open-artifact-agy` and push the `v<version>` tag locally.
- `node scripts/publish-grok-repo.mjs [--build] [--dry-run]` — sync `dist/plugins/grok/` to `JimLiu/open-artifact-grok` and push the `v<version>` tag from this computer (`--dry-run` lists the changes and pushes nothing).
- `node scripts/publish-orca-repo.mjs [--build] [--dry-run]` — commit `dist/plugins/orca/` to `JimLiu/open-artifact-orca` and push the `v<version>` tag from this computer (`--dry-run` lists the changes and pushes nothing).
- `node scripts/publish-skills-repo.mjs [--build] [--dry-run]` — commit the built `skills/open-artifact/` to `JimLiu/open-artifact-skills` and push the `v<version>` tag from this computer (`--dry-run` lists the changes and pushes nothing).
