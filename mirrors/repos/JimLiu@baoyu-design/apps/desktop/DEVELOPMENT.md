# Desktop TypeScript development

[简体中文](DEVELOPMENT.zh-CN.md)

The desktop app owns its dependencies and lock file. It is outside the root npm workspace, so root typechecking
and unit tests do not check it. Node.js 22.18+ is required.

For daily development, run this at the repository root:

```bash
npm run desktop
```

`scripts/dev-desktop.mjs` installs missing workspace/Desktop dependencies and the Electron binary, then always runs
the root build, skill build and Desktop build before launching. The daemon uses this checkout's carried runtime,
even if another installed runtime has the same or a newer version: the development profile's `runtime.pin` follows
the checkout's version, and runtime downloads are disabled for this run.

- React components use Vite + React Fast Refresh (preserving state when supported); CSS updates in place. Shared UI
  and library page sources are included. Vite listens only on `127.0.0.1`, starting at port 5173 and trying the next
  available port when needed.
- Daemon, Shell, editor, artifact-type and other runtime inputs rebuild the runtime while the app keeps running: the
  app stops its development daemon, the freshly built runtime is copied in, and the daemon starts again (including
  changes at the same version number); the open tabs load again, a tab with unsaved work is kept as it was. The app is
  never restarted for them, so an edit made while you work in another app does not bring Desktop to the front. While a
  tab has unsaved work, the new runtime waits (nothing is asked): save, then edit again or type `r`.
- Main-process, preload, standalone notice/status page and main-process library dependencies (including harness-kit
  and protocol sources, which Desktop compiles in) are not applied by themselves, since a restart brings the app to
  the front: the launcher says so, and typing `r` (or `rs`, `restart`) and Enter in its terminal rebuilds Desktop and
  restarts Electron, putting in a waiting runtime too. The restart uses the normal unsaved-work quit guard.
- The default persistent profile is `<repo>/.desktop-dev/` (gitignored), with daemon port 4890. Use
  `npm run desktop -- --home /tmp/oa-desktop --port 4891` to choose another. The default home and port 4800 are refused.
  One launcher may own a profile at a time. Other Electron app options, such as `--open <id>`, are forwarded.
  New artifacts go into the profile's own Open Artifacts folder, `<profile>-workspace/artifacts/`, never your
  `~/OpenArtifacts`. Your agents use another daemon (the default home's), so a take-over prompt copied from this run
  does not reach them: the agent says it cannot find the artifact. To build an artifact with an agent, use
  `--shared-home`.
- `npm run desktop -- --shared-home` runs on your own library instead: the default home `~/.agents/open-artifacts` and
  the daemon your agents' apps use (port 4800 by default), so the home page lists every artifact they made. The app
  uses that daemon as it runs (it never replaces it with this checkout's runtime, never stops it, and never writes
  `runtime.pin`); when none runs, it starts one the way your agents' apps would, from the runtimes they registered.
  This checkout's runtime is built once for the app but never registered in that home; later runtime changes rebuild
  nothing, since they would not reach the shared daemon: try them without `--shared-home`. A change under
  `packages/daemon/` still rebuilds that runtime and copies it in (the shared daemon is left alone), because Desktop
  runs its command line itself (Agent plugins, the runtime's status). Electron's folders go to
  `~/.agents/open-artifacts/desktop/`. `--home` (other than the default home) and test mode are refused with it.
- Build failures leave the running app available and retry on the next save. Restarts use the normal unsaved-work
  quit guard; cancelling keeps the app running. Save and type `r` again to retry. Closing Desktop or pressing Ctrl+C
  stops the watcher, Vite and the development daemon (a shared home's daemon keeps running). The profile and artifacts
  are kept.

After changing dependencies, the Vite config or the launcher itself, rerun the command (install changed dependencies
with `npm ci` at the root or in `apps/desktop` as appropriate). Rust source changes still need `node scripts/build-wasm.mjs`;
the generated WASM changes are watched. Artifact editors and the Shell are updated by the runtime rebuild and a reload of their tabs rather than React Fast
Refresh.

For a manual build and the desktop checks, build the runtime before setting up the desktop app:

```bash
npm run build
node scripts/build-skill.mjs
cd apps/desktop
npm run setup
npm run check
```

- `npm run typecheck` checks all authored TypeScript: the main process, three sandbox preloads, React renderer,
  standalone notice/status pages, build and packaging scripts, test helpers, development tests and packaged tests.
- `npm test` rebuilds the app, runs non-Electron unit tests in parallel, then runs Electron development tests sequentially. Each Electron test uses an isolated profile and port.
- `npm run test:unit` runs only the fast non-Electron unit tests in parallel (no Electron launch).
- `npm run test:electron` rebuilds the app and runs only the Electron development tests sequentially.
- `npm run check` runs the strict typecheck followed by `npm test`.
- `npm run package` builds and signs the local macOS app (on Windows: the unsigned x64 folder); run
  `npm run test:packaged` after packaging finishes.
- `npm run package:release` creates Developer ID signed, notarized ZIP / DMG files (on Windows: the installer and a
  portable ZIP, unsigned); `npm run test:release` checks
  release validation without Apple credentials. See [signing and GitHub Actions releases](RELEASING.md).

The Sheets tests wait for the grid and an unobstructed formula bar, click the field inside the editor frame,
and verify focus before typing. On Windows the Sheets, agent acceptance and unsaved-tab tests
temporarily emulate foreground focus while waiting for a hidden editor to draw and restore normal focus before
editing. The two-tab test waits for each document to show its text in front, then checks both tabs with the second
one selected. The unsaved-tab test waits for both the Shell and an editable Docs paragraph. Navigation fixtures close
pending HTTP connections when the tab closes. Each offline scenario keeps one profile through its
reopen, then stops the daemon and checks for leftover processes. If a Windows command reports
`ERR_NO_BUFFER_SPACE`, the harness logs TCP state counts before teardown. CDP timeouts include the caller's stack.

On Windows the app builds and runs (`npm run desktop`, or `electron .` after `npm run build`), and `npm run typecheck`
and `npm test` pass. Windows shows no other process's environment and ends a process without its children, so there
the harness (`test/lib/env.ts`) lists processes with PowerShell (`Win32_Process`, with their command lines), takes as a
test's what names its profile on the command line plus the daemon its `daemon.json` names and every process under it,
and stops that daemon with `taskkill /T /F`, then waits until it is gone from the list (Windows gives an ended process
its exit code before it lets go of its files and its port). The processes a test starts get the profile's folders as
`USERPROFILE`, `TEMP` and `TMP` too. Some tests do a thing the Windows way: the window's room is its page's width (the
system frame takes part of the 1280), the agent apps are found by their folders in HOME (there is no `.app`), and a
start with a link passes its arguments after `--` (Electron there refuses a start where anything follows a link).
What Windows cannot do is left out, each with its reason: installing an artifact as an app (macOS's `plutil` and
`xattr`, a package renamed onto an empty folder) and its menu items, the proxy variables in the daemon's environment, a
folder made unwritable with `chmod`, a page's own way out of full screen in a window that is never shown, and the
launcher's test (`dev-runner`): the daemon the first app starts inherits that app's DevTools socket there, so the app
restarted after `r` cannot listen on the same `--devtools-port`. Packaging
(`npm run package`, `package:release`) and `npm run test:packaged` run on Windows too, x64; the packaged suites of
installing an artifact as an app are left out there. Node.js older than 22.18 cannot run the `.ts` scripts. A daemon that runs from
`apps/desktop/resources/runtime` keeps its files open, and Windows does not delete a folder with open files: started by
an `electron .` run of your own (it outlives the app), it makes `npm run build` and `npm test` fail with `EPERM` after
they removed part of that folder. Stop it first with `open-artifacts daemon stop` (`OPEN_ARTIFACTS_HOME` set to its
home). `npm run desktop` stops its own development daemon before it copies a rebuilt runtime in.

`tsconfig.json` includes `vite.config.ts`, inherits strict workspace settings and enables `erasableSyntaxOnly`. Node runs `.ts` scripts and tests
directly. Source imports use `.ts` / `.tsx`. Esbuild emits the main entry as `out/main.mjs`, sandbox preloads as
`out/*.cjs`, and renderer scripts as browser `.js`; Electron loads only those generated files. `out/`, `resources/`
and `dist/` are generated and excluded from typechecking.

`src/contracts.ts` is the shared contract for `window.desktop`, `window.artifactApp`, `window.notice` and request/response
IPC channels. `src/ipc.ts` checks main-process handler signatures and verifies the sender; `src/ipc-client.ts` confines
Electron's untyped request transport to one adapter. Pages declare their globals in `renderer/globals.d.ts`.
`src/installed-app-types.ts` models the install journal, native operations and discriminated installation states.
Test CDP commands and events use `devtools-protocol`'s protocol map.

Desktop application updates use `src/app-update.ts` (state/schedule), `app-update-feed.ts` (GitHub desktop tags and
static Squirrel metadata) and `app-update-electron.ts` (Chromium networking/native updater). The `desktop.updates`
bridge exposes `get()`, `onChange()` and `do(check|download|cancel|install|checking|auto-download|notes, on?)`; preference
actions require a boolean. `appAutoCheck` defaults true and `appAutoDownload` false in the app settings, independently
of runtime updates. The release publisher validates the feed against the notarized ZIP. Development/ad hoc/test
builds cannot check or install; tests inject dependencies into the state controller, use fake timers and exercise the
disabled real Electron bridge. Restart installation reuses the existing unsaved-work quit guard.

`app-update-download.ts` streams the remote ZIP to a private temporary cache, counts written bytes (progress events
at most every 100 ms), verifies size/SHA-256, and serves a per-download capability feed and ZIP on 127.0.0.1 for native
signature verification/staging. Cancellation removes partial files; handoff/quit cleanup closes connections and
removes the temporary cache. The sidebar button appears only with a known newer version and opens `AppUpdateDialog`;
the window can close while a download continues. Cancellation is offered during remote transfer, before native staging.

In the update view `release` is the newest release known and `staged` the one the native updater has ready; they differ
while a newer release is offered or downloaded beside a ready one. The adapter calls `handoff()` right before it gives the
native updater a ZIP, because Squirrel removes what it had staged before it verifies the new one: `staged` is empty from
there until `update-downloaded`. Whether the app can install is `staged`, not the phase.

Add concrete fields and state variants to these contracts when extending the app. Preserve runtime checks for
IPC arguments and data read from disk or subprocesses; `unknown` belongs at those input boundaries and in generic
helpers. Do not replace application models with `any`, catch-all dynamic aliases or TypeScript suppression comments.
