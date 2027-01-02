# Notes for coding agents

Open Artifacts is an open, local-first platform that lets any coding agent produce live, editable, commentable artifacts
(slides, UI designs, design systems, whiteboards, spreadsheets, data dashboards, docs, and animated films) stored as
plain folders on disk.

> Keep this file concise. Load files in `docs/references/` only when your task touches that area.

## Workspace at a glance

| Path | Role |
| --- | --- |
| `artifact-types/<type>/` | Self-contained type skills (`SKILL.md`, `reference/`, `artifact-type.json`, built `scripts/`). |
| `skills/open-artifacts/` | Unified `/open-artifacts <type or template>` skill + vendored daemon. |
| `packages/` | Core platform (`daemon`, `shell`, `protocol`, `runtime`, `type-server`, `server-sdk`, `live-store`, `host*`, `harness-kit`, `library-page`, `model-gateway`, `media-providers`: the only place vendor media calls live: speech, transcripts, pictures, music, sound effects, video), 8 type pairs (`<type>-core` + `<type>-editor`), shared UI/canvas/export kits, and `wasm-*` bindings. |
| `crates/` | Rust crates compiled to WebAssembly (`packages/wasm-*/generated/` is committed). |
| `plugins/` | Per-app agent plugins (`claude-code`, `codex`, `cursor`, `copilot`, `antigravity`, `grok`, `zcode`, `devin`, `workbuddy`, `kimi`, `dsh`, `pi`, `omp`, `opencode`, `hermes`, `chatgpt`, `trae`, `minimax`, a light plugin whose launcher runs the computer's runtime, `doubao`, a light skill uploaded as a ZIP, and `grok-bot`, a skill given to a Bot as a ZIP) and the Orca app plugin (`orca`). |
| `examples/` | Runnable agent-app integrations (`harness-node`, `harness-electron`, `harness-stdio`, `host-app`), host plugins, and `blog-endpoint`, a blog that docs can be sent to. |
| `apps/desktop/` | Open Artifacts Desktop (Electron, strict TypeScript): sidebar, tabs of artifacts, the library page as home, bundled runtime, no agent. Own `package.json`; not a workspace, not in `npm test`. |
| `docs/` | Bilingual user & agent guides (`*.md` and `*.zh-CN.md`), `docs/types/`, the integrator guide (`docs/integrating*`, `docs/spec/`), and contributor `docs/references/`. |
| `scripts/` | Build, plugin packaging, WASM, npm staging/publishing, and changelog scripts. |
| `deploy/docker/stage.sh` | Files the host image needs, including type references. Check with `packages/host/test/docker-stage.test.ts` after building. |
| `deploy/azure/` | Bicep template for Azure Container Apps (Postgres catalog, artifacts in Blob Storage). A change to those settings of the host updates it, its README and `docs/hosting-azure*.md`. |
| `e2e/` | End-to-end tests driving built artifact types via CLI and Chrome DevTools Protocol. |

## Essential commands

After changing Motion fonts or the stage, rebuild before checking both the player and the offline stills page. The `motion/night-trains` fixture exercises both.

```bash
npm run build                  # Build CLI, support.js, all 8 editors, Shell, frame-host, DSH plugin, media providers and validate OpenCode GUI files
npm run desktop                # Fresh local Desktop + Vite React/CSS hot updates; runtime edits restart only the daemon, main/preload wait for `r` (--shared-home: your real library)
npm run build -- --only cli    # Partial build: cli|support|editors|types|shell|frame|dsh|opencode|media (sea: single executable, only when asked)
node scripts/build-plugins.mjs # Build unified skill + dist/plugins/<name>/ (the skill also carries vendor/agent-plugins/)
npm run typecheck              # TypeScript check across the workspace
npm test                       # Unit & integration tests (scripts/run-tests.mjs: shared-process pure pool + isolated pool)
npm run test:unit              # Pure shared-process unit pool only
npm run test:integration       # Process-isolated stateful/server/subprocess pool only
npm run test:packaging         # No-browser packaged plugin and runtime lifecycle suites (also run in Ubuntu CI)
npm run check                  # typecheck + unit/integration tests
npm run e2e                    # Full E2E suite (supports: --only <suite>, --no-browser, --concurrency <n>)
node scripts/bump-version.mjs <x.y.z>   # Set the one version everywhere it is kept (--check: is it the same everywhere; --list; --dry-run)
node scripts/build-deltas.mjs  # After build-npm.mjs: what runtime updates download, from the last 5 releases (the release runs it)
node scripts/desktop-changed.mjs        # Does the next release need a Desktop release? (--json)
node scripts/desktop-compat.mjs         # The newest Desktop release's code on this runtime (build Desktop first)
node scripts/token-budget.mjs  # Size of every text an agent gets, beside its limit (run after changing one)
npm run test:sea               # Build and test the single executable (official Node 25.5+; not in npm test)
open-artifacts doctor --harness <name> [--session <id>]   # Check a setup; with --session, an app's conformance run
node scripts/build-wasm.mjs    # Only needed when modifying Rust crates in crates/
cd deploy/cloudflare && npm ci && npm run build # Cloudflare Workers, after the root build (OA_WORKER_ENTRY=<file> replaces the site Worker's entry: deploy/cloudflare/README.md)
cd apps/desktop && npm run setup && npm run check   # Desktop app: needs npm run build && node scripts/build-skill.mjs first
cd apps/desktop && npm run package && npm run test:packaged   # Desktop: local ad hoc macOS .app and its checks
cd apps/desktop && npm run package:release      # Developer ID signed, notarized ZIP/DMG; see apps/desktop/RELEASING.md
```

Node.js **22.18+** is required.

Use major version tags for GitHub Actions across CI and release workflows.

Render Doubao Work's packaged skill with temporary OS and Open Artifacts home directories so its catalog lists only built-in types.

Check and Check (Windows) run all of `npm run check` on Node 24 for every pull request and push to `main`.
Typechecking, the unit pool and three isolated shards run in parallel. Each test runner builds its own checkout.
Reproduce a shard with `npm run test:integration -- --shard 1/3` after building. The Ubuntu unit runner stages
the skill and npm packages and runs `test:packaging`. Windows reuses its unit build for Desktop regressions.
Desktop release still runs the full native suites. Run `npm run e2e` locally.
Tests must pass on both platforms. See "Tests that also run on Windows" in `docs/references/build-test-release.md`.

## Git workflow

- Commit changes proactively as you complete milestones rather than leaving finished work uncommitted.
- Once a task is complete and verified, proactively merge the changes into `main`.
- When merging into `main`, squash all commits for the task into a single commit on `main` (e.g. `git merge --squash <branch>` and commit), keeping any `Co-authored-by` trailers.

## Issue attribution

When a commit addresses a GitHub issue, include the issue author as a co-author by default. Leave a blank line after
the commit message body, then add one `Co-authored-by: Name <ID+LOGIN@users.noreply.github.com>` trailer per distinct
issue author. Use their login if they have no display name. Keep these trailers when squashing commits.

## Security rules that stay

Change these only when the project owner says so in as many words:

- **No server keeps a person's API keys.** Keys for models, media services and send targets stay on the person's own
  computer. A host, the share service, a remote and the website neither ask for them, nor accept them, nor store them.
- **No third-party templates in the official marketplace** until every version is reviewed and what a template can do is
  isolated. Other people's templates come from marketplaces that people add themselves, are never updated by themselves,
  and never carry the Official mark.

Official templates reach people only through a list a maintainer signed by hand. Never sign it in CI, never ask for or use a
signing key, and never weaken the check: [docs/references/official-templates.md](docs/references/official-templates.md).

## Documentation sync rule (mandatory)

Whenever you **add, remove, or modify** a user-facing or agent-facing feature, you MUST update the corresponding
documentation in the same change—both English (`*.md`) and Simplified Chinese (`*.zh-CN.md`).

| If you change… | Update these docs |
| --- | --- |
| How templates are made, shared or installed (`/open-artifacts new-template`, Make a template, Export, `types pack`, `types install` sources) | `skills/open-artifacts/reference/new-template.md`, `docs/templates.md` & `.zh-CN.md`, `docs/custom-types.md` & `.zh-CN.md`, the skill's text in `packages/protocol/src/skill.ts` (then `node scripts/build-skill.mjs`), and `plugins/README.md`. |
| How the official list is signed, checked or withdrawn, or what holds an update back (`marketplace-signature.ts`, `official-list.ts`, `withdrawn-templates.ts`, `instruction-steps.ts`, `scripts/sign-templates.mjs`) | `docs/references/official-templates.md`, `docs/templates.md`, `docs/custom-types.md` (Marketplaces, Updates), `docs/agent-guide.md` & their `.zh-CN.md`, `docs/references/architecture.md`. |
| Where a person's keys are kept (`keyStorage`, `key-keeper.ts`, `secret-store.ts`), the hourly and daily limits, or `doctor`'s `keys` check | `docs/settings.md`, `docs/send.md`, `docs/hosting.md`, `docs/integrating/security.md` & their `.zh-CN.md`, `docs/references/architecture.md`. |
| An artifact type's features, commands, format, imports, or exports | `artifact-types/<type>/SKILL.md` (+ `reference/`), `artifact-types/<type>/artifact-type.json`, `docs/types/<type>.md` & `.zh-CN.md`, and `docs/artifact-types.md` & `.zh-CN.md` (plus `README.md` & `README.zh-CN.md` if summary/exports change). |
| Add or remove an artifact type | All of the above, plus `skills/open-artifacts/SKILL.md`, `docs/README.md` & `.zh-CN.md`, `README.md` & `README.zh-CN.md`, `plugins/README.md`, `docs/references/artifact-types.md`, and the type lists in `.github/ISSUE_TEMPLATE/bug.yml` & `feature.yml`. |
| MCP tools, CLI commands, hooks, or comment/wake behavior | `skills/open-artifacts/SKILL.md`, `docs/agent-guide.md` & `.zh-CN.md`, `plugins/README.md`, and `docs/references/architecture.md`. |
| The Harness API, `harness-kit`, the Shell embed protocol, harness profiles, or `examples/harness-*` | `docs/integrating*.md` and `docs/integrating/` (EN & zh-CN), `docs/spec/` (EN & zh-CN), `packages/harness-kit/README.md`, the example's README. |
| What an app that carries Open Artifacts can say (`host.json`), `oa.templates`, `embedLibrary`'s options, or a sentence that sends the person somewhere (`person-step.ts`) | `docs/integrating/host-app.md` & `.zh-CN.md`, `docs/spec/harness-api.md` and `embed.md` (EN & zh-CN), `packages/harness-kit/README.md`, `examples/host-app`. |
| What a packaged runtime folder holds, or the `open-artifacts runtime` commands (`runtime pack`) | `docs/integrating/runtime.md` & `.zh-CN.md`, `packages/harness-kit/README.md`, `docs/references/build-test-release.md` (Shared page files), `docs/references/architecture.md`. |
| Agent app plugins or install steps | `plugins/<app>/README.md`, `plugins/README.md`, `README.md` & `README.zh-CN.md`. |
| The `open-artifacts agents` command (its subcommands, states, drivers, messages, variables) or Desktop's Agent plugins page | `plugins/README.md` (Install and upgrade), the app's `plugins/<app>/README.md`, `docs/agent-guide.md` & `.zh-CN.md`, `docs/settings.md` & `.zh-CN.md`, `README.md` & `README.zh-CN.md`, `docs/references/architecture.md`, `docs/references/build-test-release.md`, `e2e/README.md`. |
| Where a doc can be sent (a service, its settings, fields or limits, the Send targets section, Send to on the Export page, `open-artifacts send`, Artifact call `send`, the program protocol) | `docs/send.md` & `.zh-CN.md`, `docs/integrating/send-program.md` & `.zh-CN.md`, `docs/integrating/blog-endpoint.md` & `.zh-CN.md` with `examples/blog-endpoint`, `docs/settings.md` & `.zh-CN.md`, `docs/agent-guide.md` & `.zh-CN.md`, `plugins/README.md`, `docs/references/architecture.md`, and `e2e/README.md`. |
| Where new artifacts go, a settings key, `open-artifacts config`, or a shipped profile's `policy.artifacts` | `docs/settings.md` & `.zh-CN.md`, `plugins/README.md` and the app's `plugins/<app>/README.md`, `docs/spec/profile.md` & `.zh-CN.md`, `docs/references/architecture.md`. |
| What Desktop's update downloads, says or waits for (`update-plan.ts`, `app-update*.ts`, code packs), or what a runtime update downloads or says (`runtime-delta*.ts`, `runtime-content.ts`, `scripts/build-deltas.mjs`, `scripts/release-marks.json`, `RuntimeCheck`, `RuntimeStatus.download`) | `docs/settings.md` & `.zh-CN.md` (Updates in Desktop), `README.md` & `README.zh-CN.md`, `apps/desktop/README.md`, `apps/desktop/RELEASING.md` & `.zh-CN.md`, `docs/integrating/runtime.md` & `.zh-CN.md`, `docs/spec/harness-api.md` & `.zh-CN.md`, `docs/references/architecture.md`, `docs/references/build-test-release.md`, `e2e/README.md`. |
| Anything counted, sent or shown by the anonymous statistics (fields, names, when, the switch, the notice) | `docs/statistics.md` & `.zh-CN.md` first (it promises exactly what is sent), then `docs/settings.md`, `docs/templates.md`, `docs/agent-guide.md`, `docs/integrating/runtime.md` & their `.zh-CN.md`, `docs/references/architecture.md`. |
| Self-hosting, remotes, or host plugins | `docs/hosting*.md`, `docs/connecting-agents*.md`, `docs/plugins*.md` (both EN & zh-CN), `packages/host/README.md`. |
| Build scripts, workspace packages, or release workflow | `AGENTS.md`, `docs/references/build-test-release.md`, `docs/references/architecture.md` (and `CONTRIBUTING.md` when local setup or issue guidelines change). |

See [docs/references/docs-maintenance.md](docs/references/docs-maintenance.md) for the full checklist and writing conventions.

## Releasing

Every release gets a `CHANGELOG.md` entry written from commit history; the Publish to npm workflow refuses a tag
without one and uses the entry as the GitHub release notes. The same run commits each agent plugin's build to the
repository its app installs it from (`scripts/publish-plugin-repo.mjs --all`: `open-artifacts-claude-code`, `-codex`,
`-copilot`, `-cursor`, `-devin`, `-zcode`, `-hermes`, `-agy`, `-grok`, `-workbuddy`), the Orca plugin to `open-artifacts-orca` and the
skill to `open-artifacts-skills`, and attaches one `open-artifacts-<app>.zip` per plugin to the GitHub release
(`bash scripts/package-plugins.sh` preserves the ready-made Doubao Work and Grok Bot ZIPs). A release also ships Open
Artifacts Desktop, at the same version under its own `desktop-vx.y.z` tag, only when `node scripts/desktop-changed.mjs`
says so (step 5); nothing tags it for you.
Otherwise the newest Desktop keeps its older version, gets the new runtime from npm and stays the website's download. The
version in the repository is one number everywhere all the same, Desktop's included. A release is done when Publish to npm
has passed for `x.y.z`, and Desktop release too when it has a Desktop tag. The website (open-artifacts.ai) is maintained
outside this repository and is deployed separately after a release.

The npm workflow builds in a job without any right to publish, and publishes in one that installs no dependency. Keep it
so: a step that needs an npm package belongs in `build`
([What can publish](docs/references/build-test-release.md#what-can-publish)).

The same workflow publishes the deltas from the last five releases as `@openartifactsai/cli-delta` (dist-tag `delta`): about
1 MB instead of 40 for who updates the runtime. One that fails is a warning, never a failed release. A maintainer claims
that package once (`node scripts/publish-npm.mjs --claim`); until then none are made and updates download the whole package.
Daemons already installed check a delta by the digest of `packages/daemon/src/runtime-content.ts`: change how it is worked
out and none of them can use one any more.

Desktop release pins one trusted commit. Development tests, the macOS launcher test and the two native packages
run in separate checkouts in parallel. Publication requires all of them. Retry failed jobs in the same run to reuse
verified candidates, especially if the publisher has already uploaded assets.

On a provisioned release Mac, after pushing the commit to main, start
`caffeinate -i node "$HOME/.open-artifacts-release/runner/arm.mjs" "$(git rev-parse HEAD)"` in a separate terminal.
Push both tags when it prints `READY` (a release without Desktop needs no Mac). If the launcher is missing or the VM cannot start, proceed with the same
tag push on GitHub. Only Desktop's signing job can use the disposable Mac. Never install an Actions listener on
the host or put a runner administration token in CI. See `apps/desktop/RELEASING.md` for rehearsal and fallback.

Keep Copilot's Agent Plugins 1.0.0 paths in sync with `scripts/publish-plugin-repo.mjs` when changing its
[package layout](plugins/copilot/README.md#what-it-adds).

The first release with the anonymous statistics (`docs/statistics.md`) needs the service first: do not tag it before
<https://open-artifacts.ai/api/v1/stats/templates> answers 200 and <https://open-artifacts.ai/plugins/privacy/> says what
is sent. Until then the published policy says that nothing is.

0. When nobody should stay below some version (a security fix, lost data), set `importantSince` in
   `scripts/release-marks.json`: everyone with an older one is told at once, not at most once a day. When this runtime needs
   a newer Desktop, set `minDesktop` there: Desktop then offers it only together with that app. Nothing else holds back for
   the mark: another app on the computer shows it and may still install the runtime, so a runtime that would break the
   Desktop people have is kept from it by the protocol versions it speaks, not by this. A mark stays until a later one takes
   its place.
1. Run `node scripts/bump-version.mjs x.y.z`: it sets the one version in every package, plugin manifest, marketplace,
   built-in type, Desktop and the lockfiles, then lists the files that still name the old one (look through them).
   `--check` says whether all are the same. A new place that keeps the version goes in its `PLACES`. It never touches a
   type's `formatVersion`: set that by hand, to this release, only when the type now writes files an older release must
   not write over ([artifact types](docs/references/artifact-types.md)).
2. Run `node scripts/changelog.mjs` to list commits since the last `v*` tag (`node scripts/changelog.mjs <from> <to>`
   for another range).
3. Add a `## [x.y.z] - YYYY-MM-DD` section at the top of `CHANGELOG.md` (one-line summary, then `### Added`,
   `### Changed`, `### Fixed`, and `### Removed` when needed), plus the compare link at the bottom. From 0.14.0, a
   release that changes what integrators see (the Harness API, Shell and wake messages, `harness-kit`, shipped harness
   profiles, the stdio bridge) also needs `### Integrators`; `--check` names the files.
4. Check it with `node scripts/changelog.mjs --check x.y.z` (a shallow clone skips the Integrators rule with a
   warning; the publish workflow fetches full history, so it checks it), commit, and push the commit to `main`.
5. Run `node scripts/desktop-changed.mjs` on that commit: does this release need Desktop? On `No Desktop release`, tag
   the commit `vx.y.z` alone and push that tag. On `No Desktop release is needed, but look at the list`, do the same unless
   the app itself needs a change listed there. On `Release Desktop with this version`,
   immediately tag that same commit twice, `vx.y.z` and `desktop-vx.y.z`, and run
   `git push --atomic origin vx.y.z desktop-vx.y.z` while main CI runs. The tag workflows build in parallel.
   npm requires its own tag, verified candidate and both main push checks. It can ship without a Desktop tag.
   For npm first, push the npm tag immediately and push the Desktop tag at the same SHA after npm succeeds.
   Desktop also requires the npm candidate. Retry only failed jobs on their original runs.
   If a source fix is needed, use a fresh version and tags. Confirm every release you tagged before calling the release done.
   `gh run list --workflow publish-npm.yml -L 1` shows `success` for `vx.y.z`. With a Desktop tag, so does
   `gh run list --workflow desktop-release.yml -L 1` for `desktop-vx.y.z`, and `gh release view desktop-vx.y.z` lists the
   DMG and the `-win32-x64-setup.exe`. When Desktop release
   fails, fix it and run its publish again (`apps/desktop/RELEASING.md`, Publish); a Desktop release skipped by mistake
   is published later from its existing tag with `gh workflow run desktop-release.yml --ref main -f mode=publish -f
   tag=desktop-vx.y.z`. For 0.27.0 only, dispatch from main so the Windows checks use the two test fixes
   documented in apps/desktop/RELEASING.md; for 0.28.0 only, dispatch from main for the macOS test timeout fix.
   For 0.31.1, dispatch from main so both platforms use the missing library response declaration for typechecking.
   Each retry packages the original tag.
6. 0.23.0 only (the rename): new npm names are claimed first with `node scripts/publish-npm.mjs --claim`. Once the
   workflow has passed, from a computer signed in to npm: `node scripts/build-npm.mjs --legacy`,
   `node scripts/publish-npm.mjs --legacy` (the bridge packages under the old names), then
   `node scripts/publish-npm.mjs --deprecate-legacy`; `--dry-run` first for each. See
   `docs/references/build-test-release.md` (Releasing, step 8).

Desktop's package and lockfile share the runtime version. Its `desktop-vx.y.z` tag (step 5) triggers
`.github/workflows/desktop-release.yml`: the macOS build (Developer ID signing, notarization, native checks) and the
Windows x64 build (Squirrel installer and portable ZIP, unsigned, native checks), published together as immutable
GitHub assets. Release packaging also signs the app's code alone (the code ZIP, about 1 MB) and generates
`open-artifacts-desktop-darwin-arm64.json`, which the updater reads, and `open-artifacts-updates-darwin-arm64.json` for apps
through 0.43.4, plus the files Open Artifact 0.19.x apps update from (`desktop-updates-darwin-arm64.json`, the ZIP
under its old name). Use `mode=validate` before the first release; secrets live in `macos-release`. See
`apps/desktop/RELEASING.md` (EN / zh-CN).

## Progressive-loading references

Read these only when relevant to your task:

- [docs/references/architecture.md](docs/references/architecture.md) — Platform architecture, package responsibilities, MCP & wake flow, hosting, WASM crates.
- [docs/references/artifact-types.md](docs/references/artifact-types.md) — Storage models, `artifact-type.json`, editor/core split, adding or modifying a type.
- [docs/references/build-test-release.md](docs/references/build-test-release.md) — Build pipeline details, WASM & plugin builds, testing, npm publishing & release checks.
- [docs/references/official-templates.md](docs/references/official-templates.md) — Signing the official template list, withdrawing a version, what holds an update back.
- [docs/references/docs-maintenance.md](docs/references/docs-maintenance.md) — Full documentation inventory, sync rules, bilingual parity, and style guide.
- [docs/README.md](docs/README.md) — User & agent documentation index (EN / zh-CN).
