# Desktop releases: macOS signing, and Windows

[简体中文](RELEASING.zh-CN.md)

Open Artifacts Desktop ships for macOS Apple Silicon as a Developer ID signed, hardened, notarized and stapled app
inside a ZIP and a signed, notarized, stapled DMG, and for Windows x64 as an installer and a portable ZIP, not code
signed yet ([Windows](#windows)). Its stable bundle ID is `dev.openartifact.desktop`. Desktop,
its lockfile and the bundled runtime use the same version. Signed releases check GitHub for desktop updates;
the runtime's own updates are separate. Artifact apps created on the user's Mac still receive local ad hoc signatures.

## Signing material

Use a **Developer ID Application** certificate with its matching private key, exported as a password-protected `.p12`
(include the Developer ID intermediate certificate). An Apple Developer website `.cer` download alone cannot sign.
Keep the encrypted `.p12` and private-key backup outside the repository and store the password separately in a keychain
or password manager. Verify restoration by importing into a temporary keychain and signing a real executable.

The local setup stores encrypted material under `~/.open-artifacts-release/signing/`, with an inventory identifying
the certificate, Team ID and the password's keychain service/account. A local backup still needs a separate secure
backup for recovery on another Mac. Never commit or upload private keys, `.p12`, `.p8`, passwords or keychain databases
as release files or Actions artifacts. A setup made before the rename to Open Artifacts can keep its
`~/.open-artifact-release/` folder and its `open-artifact-notary` profile: nothing reads the folder by name, and
`OA_NOTARY_PROFILE` names the profile.

Public identity lookup:

```bash
security find-identity -v -p codesigning
```

For notarization use either an Apple Account with an **app-specific password** or a team App Store Connect API key.
The normal Apple Account password is not a notarization credential. Configure a local profile interactively:

```bash
xcrun notarytool store-credentials open-artifacts-notary \
  --apple-id '<Apple Account>' --team-id '<TEAM_ID>'
xcrun notarytool history --keychain-profile open-artifacts-notary
```

For a team API key, use `--key /secure/AuthKey_<KEY_ID>.p8 --key-id <KEY_ID> --issuer <ISSUER_ID>` instead.
Do not put passwords in commands you paste into chat or logs.

## GitHub configuration

Create the repository Environment **`macos-release`**, allowing the `main` branch and `desktop-v*` tags. Configure:

| Name | Kind | Value |
| --- | --- | --- |
| `OA_MAC_CERTIFICATE_BASE64` | Secret | Base64 of the encrypted `.p12` |
| `OA_MAC_CERTIFICATE_PASSWORD` | Secret | `.p12` password |
| `OA_MAC_SIGNING_SHA1` | Variable | Exact uppercase certificate SHA-1, 40 hex characters |
| `OA_APPLE_TEAM_ID` | Variable | Apple Team ID, 10 characters |
| `OA_NOTARY_APPLE_ID` | Secret | Apple Account used for notarization |
| `OA_NOTARY_APP_PASSWORD` | Secret | Its app-specific password |

Alternatively replace the two Apple Account secrets with `OA_NOTARY_API_KEY_BASE64`, `OA_NOTARY_KEY_ID` and
`OA_NOTARY_ISSUER_ID` (team API key). Configure one notarization method. Secrets are supplied only to the credential
step. It imports the certificate into a temporary keychain, signs/runs a probe, checks the exact fingerprint and
Apple access, and stores a temporary `open-artifacts-notary` profile. The keychain password is generated for each run.
An `always()` cleanup step restores the keychain search list and deletes the temporary material on success or failure.

Start with the **Desktop release** workflow, `mode=validate`, on `main`. This checks credentials without building or
publishing an app. After the workflow is on `main`:

```bash
gh workflow run desktop-release.yml --ref main -f mode=validate
gh workflow run desktop-release.yml --ref main -f mode=package
```

All modes validate the tag input before checkout and require its commit to be on `origin/main` before executing
repository code or accessing signing credentials. The `plan` job pins the commit for every checkout. In `package`
and `publish`, both platforms run development tests in parallel with packaging. The macOS launcher test has its
own runner because it rewrites the bundled runtime. Each runner tests one file at a time. Only the macOS package
job imports signing credentials, after typechecking. A candidate can finish before the other tests, but publication
requires all three test jobs and both package jobs to pass.

`package` builds and tests the runtime and desktop app, signs and notarizes the app and DMG, signs the
[code pack](#code-packs), and uploads only the ZIP, DMG, code ZIP, three `.sha256` files, `release.json`,
`open-artifacts-updates-darwin-arm64.json` and `open-artifacts-desktop-darwin-arm64.json`, plus the update files of
Open Artifact 0.19.x apps (`Open-Artifact-<VERSION>-darwin-arm64.zip` and `desktop-updates-darwin-arm64.json`, see
[below](#from-open-artifact-019x)), as the `open-artifacts-desktop-macos-arm64` Actions artifact (14 days). Beside
it, the Windows job builds and tests the Windows candidate and uploads it as `open-artifacts-desktop-windows-x64`
([Windows](#windows)). It creates no GitHub Release. The development tests run on arm64 `macos-15` and
`windows-latest`. Generated WASM is committed, so these jobs need no Rust/WASM rebuild.

## Isolated signing Mac

Only the macOS signing and packaging job can use the local Mac. On a provisioned Apple silicon Mac, push the
release commit to main first. In a separate terminal, start the installed launcher with the exact main commit.

```bash
caffeinate -i node "$HOME/.open-artifacts-release/runner/arm.mjs" "$(git rev-parse HEAD)"
```

Keep that terminal open. When it prints `READY`, push the release's two tags together within three minutes.
For a rehearsal, use `gh workflow run desktop-release.yml --ref main -f mode=package` in place of the tag push.
Use `mode=validate` for a credentials-only test. Each invocation serves just one job. Add `--probe` to the
launcher command to check VM startup, registration and disposal without offering a signing job.

An absent, expired or mismatched offer, a different historical checkout or an unavailable guard selects
GitHub's `macos-15`. If the VM disappears after selection and the job stays unassigned for 90 seconds,
**Mac signing fallback** cancels the first attempt and retries interrupted jobs in the same run. Other unfinished
checks can restart. Retries always use GitHub. If a runner already accepted the job, inspect any failure before
retrying. Every signing, notarization, packaged-app test and publication gate is unchanged.

The installed launcher is a reviewed copy of `scripts/mac-runner/arm.mjs` outside the checkout. The host needs
`gh` access to administer repository runners and variables. Only the host holds those credentials. It clones a
stopped Lume `oa-sign-base` template into a fresh NAT guest, checks the pinned SSH key, graphical session,
firewall and command line tools, then registers a single-use runner with one random label. The public
`OA_MAC_SIGNER` variable holds only the commit, time and label. The guest's non-admin `signer` account
has no host mounts, clipboard, audio or VNC. A root-owned hook checks the workflow, job, ref, commit and
first attempt before any step. Apple credentials still come from `macos-release`.

After use, confirm the launcher prints `Destroyed`. If the host loses power, check for a stale `oa-sign-*`
registration and clone before the next run. Remove only that job's registration and VM, keeping the stopped
`oa-sign-base` template. The next launcher removes expired offers. Keep the template and signed runner
distribution current. Review [the template checklist](../../scripts/mac-runner/README.md) before rebuilding it.

## Publish

A release of Open Artifacts publishes Desktop when Desktop changed. Ask once what will be released is committed:

```bash
node scripts/desktop-changed.mjs          # --json for a script
```

It builds the app of the newest `desktop-v*` tag and of `HEAD`, both with the packages installed here, compares them and
ends with one answer. Only what is committed counts. It takes about ten seconds.

| It says | Why | Do |
| --- | --- | --- |
| Release Desktop with this version (`release`) | What is around the code changed (Electron, the boot code, the signature, `Info.plist`, an icon); or the app's own code did (`apps/desktop`, `packages/library-page`, `packages/harness-kit`, `packages/ui`, an npm package in the bundles); or `minDesktop` in `scripts/release-marks.json` names a Desktop that is not released yet | Push both tags |
| No Desktop release is needed, but look at the list (`optional`) | Only code that the runtime has too changed, or only the packaging | Push both tags when the app itself needs one of the changes listed, else the runtime's alone |
| No Desktop release (`none`) | The app is the same | Push the runtime's tag alone |

Without a Desktop release, the newest Desktop keeps its older version and gets the new runtime from npm, and the website
goes on offering that Desktop: it finds the newest `desktop-v*` release by itself. The version in the repository is still one
number, Desktop's `package.json` included. `node scripts/desktop-compat.mjs` checks that this works: it starts the newest
Desktop release's code on the runtime of this checkout and, when the app names an older `minRuntime`, this code on that
runtime. Check (Windows) runs it for every pull request and push to main, and npm publishing waits for that check.

When Desktop is released, the `desktop-v<VERSION>` tag goes on the same commit as the runtime's `v<VERSION>`, and both are
pushed together (`AGENTS.md`, Releasing). Nothing tags Desktop for you.

1. Run `node scripts/bump-version.mjs <version>` in the repository root: it raises desktop `package.json` /
   `package-lock.json` with the runtime and the other packages. Write the matching
   `CHANGELOG.md` entry and run `node scripts/changelog.mjs --check <version>`.
2. Push the tested commit to `main`, then immediately push its two tags together
   (`git push --atomic origin vx.y.z desktop-vx.y.z`). CI and both release builds run in parallel.
   Only stable versions without leading zeros are accepted. The tag must match the app, lockfile and runtime, and its
   commit must be on `origin/main`.
3. The tag automatically runs **Desktop release** in `publish` mode. To publish an existing desktop tag manually:

```bash
gh workflow run desktop-release.yml --ref main -f mode=publish -f tag=desktop-v<VERSION>
```

For 0.27.0, use the manual command above to retry the Windows checks. The workflow verifies that `e49bfe2e8f`
is on main and changes only `test/lib/editing.ts` and `test/settings.test.ts`. It runs the full Windows
development tests with those fixes, then restores both files in the test checkout. Packaging requires a clean checkout and all packaged
tests run from the original tag.

For 0.28.0, use the same manual command to retry the macOS checks. The workflow verifies the pinned startup timeout
test fix is on main and changes only `test/dev-runner.test.ts`. Only the launcher test uses this fix. The package
job uses the original tag throughout.

For 0.31.1, use the manual command above on main. Both platforms typecheck with the missing
`design-systems.default` response declaration from `55c7f809`. The workflow verifies the commit and restores
`src/library.ts` from the tag before packaging. The development tests use a separate checkout of the tag.

Both paths build from the tag, run desktop checks, notarize/staple the app before archiving, verify the extracted ZIP's
signature, fingerprint, ticket and Gatekeeper assessment, separately sign/notarize/staple the DMG, and test the signed
packaged app and artifact apps. URL-scheme registration remains the existing explicit `OA_DESKTOP_URL_SCHEME=1` packaging option;
it declares `open-artifacts` and, for links written before the rename, `open-artifact`.

The separate publisher receives no Apple secrets. It checks the source, signer and file hashes of the macOS candidate
and the source and hashes of the Windows one. It checks any existing assets before uploading missing files in a batch.
It downloads and verifies every draft asset before publishing, then checks anonymous downloads up to four at a time.
Each phase uses a fresh directory and compares every file by SHA-256. A published release takes no new
asset, so a failed Windows build stops the macOS release too: fix it and publish the tag again (or a new version).
The Desktop release leaves GitHub's existing Latest release unchanged. Both publishers require both main push checks
and npm packaging at the same commit. Only Desktop waits for tested native packages.
Retry failed CI checks on their original runs, then retry each failed tag workflow. Keep the
original tags in place. Use a new version for a code change. Manual retries through 0.40.5 retain their original checks.

Existing assets are immutable: retry the failed **publish job** to reuse the same build artifacts. Different bytes
for an existing filename are refused, including a partially uploaded draft. A rebuild that differs needs a new
version/tag. The source commit, signer, Apple submission IDs and SHA-256 hashes are recorded in `release.json`, and
the Windows source commit and hashes in `release-win32-x64.json`.

## Code packs

Most Desktop releases change only the app's code, which is about 1 MB of a ZIP of 166 MB. So each macOS release also carries
that code alone, and an installed app runs it from its next start on, from outside its package:

| File | What it is |
| --- | --- |
| `Open-Artifacts-<VERSION>-darwin-arm64-code.zip` | `Open Artifacts Code.bundle`, signed with the app's Developer ID: the same `out/` as in the app's `app.asar` without the boot code, and a `package.json` with `version`, `shell` and `minRuntime`. |
| `open-artifacts-desktop-darwin-arm64.json` | The manifest the app reads (`src/desktop-manifest.ts`): `version`, `shell`, `codeId`, `minRuntime`, `importantSince`, and the name, size and SHA-256 of the whole ZIP and of the code ZIP. |

Apps through 0.43.4 do not know these files. They go on reading `open-artifacts-updates-darwin-arm64.json` and take the
whole ZIP, as 0.19.x apps do by their own feed.

**Two ids.** `shell` is a digest of everything that is not the app's code: Electron's version, the boot code, the
signature asked of a pack, how the app is packaged, its `Info.plist` additions, entitlements and icons. A pack runs only
in an app with the same one, so a change of these reaches people as the whole app without anyone having to decide it.
`codeId` is a digest of the code without its version and release notes. `scripts/build-code-pack.ts` works out both, and
`release.json` records them.

**Starting.** The packaged app's entry is `out/boot.mjs` (`src/boot.ts`). It runs the app's own code, or the pack in
`<userData>/code/` when that is newer, has the app's `shell`, and passes `codesign --verify --strict` with the
requirement in the app's `package.json`: Apple's Developer ID chain, our Team ID and the bundle's identifier. It checks
before every start, and says what it chose in one `[boot]` line of the app's log:

- A pack that was changed after it was signed is deleted; the next update can bring it again.
- One that throws while it loads is marked bad, and the app starts again with its own code.
- One that does not come up in three starts is marked bad. A version marked bad comes as the whole app instead.
- A start that only hands its arguments to the app already running counts for nothing.

Windows, development runs and artifacts installed as apps take no packs. A change of `src/boot.ts` or
`src/code-state.ts` changes `shell`, so both stay small.

**Signing.** `package:release` signs the pack with the identity of the app, with a secure timestamp, so that it stays valid
after the certificate expires. It then unpacks the ZIP again and runs the app's own checks on it, with the `package.json`
read from the app just built: the pack must be taken, and refused with one byte added. Anything else stops the packaging. No
other key or secret is involved. The pack is not notarized: Gatekeeper asks about programs about to run and files with the
quarantine mark, and a pack is read as data by an app that runs already and wrote it without that mark.

`npm run package` makes a pack too, in `dist/code/`, signed ad hoc, for an app that asks only for the bundle's identifier.
No release can carry that requirement: `package:release` stops when it finds it in the app, and an app with `desktopUpdates`
takes no pack under a requirement that does not start at Apple.

**What a maintainer sets.** `importantSince` in `scripts/release-marks.json`: apps older than that version are told of the
update at once. `minRuntime` in `apps/desktop/package.json`, which is not there by default: the oldest runtime this code
works with. Without it that is the release's own version. Name an older one only when `desktop-compat.mjs` passes with it.

**Order.** `release.ts` writes the manifest last, from the files as they will be published, and the publisher works it out
again and compares. Every file is uploaded to a draft, downloaded and verified before the release becomes public, so nobody
reads a manifest that names a file that is not there.

## Windows

Both Windows jobs run on `windows-latest` without secrets. Each sets the screen to 1920x1080 so the app's 1280x820
window fits and builds the runtime independently. The development job runs `npm test`. The `build-windows` job runs
`npm run typecheck`, `npm run package:release` and `npm run test:packaged`. `scripts/package.ts` packages x64 with the app's
`.ico` (drawn by `scripts/placeholder-icon.ts`) and, with `--release`, `scripts/windows-distribution.ts` makes:

| File | What it is |
| --- | --- |
| `Open-Artifacts-<VERSION>-win32-x64-setup.exe` | Squirrel.Windows installer (`electron-winstaller`): installs for the person, without administrator rights, into `%LOCALAPPDATA%\OpenArtifacts\app-<VERSION>\`, adds Start menu and desktop shortcuts, starts the app, and is listed in Installed apps for removal. |
| `Open-Artifacts-<VERSION>-win32-x64.zip` | The same app, portable: one `Open Artifacts` folder; run `Open Artifacts.exe` in it. Made with Windows' own `tar.exe` before Squirrel adds its `Squirrel.exe` to the packaged folder. |
| `*.sha256`, `release-win32-x64.json` | Checksums, and the record of version, source commit, `signed: false` and the two files' SHA-256. |

Setup.exe starts the app once with `--squirrel-install`, `--squirrel-updated`, `--squirrel-uninstall` or
`--squirrel-obsolete`; `src/squirrel.ts` answers each before anything else starts (Squirrel's `Update.exe` makes or
removes the shortcuts) and quits. Running the installer of a newer version over an installed one updates it in place.

Neither file is code signed yet, so SmartScreen asks before the first start (**More info**, then **Run anyway**), and
the release notes say so. The Windows app does not check for updates (`app-update.ts` is macOS only), and installing
an artifact as an app is macOS only. On a Windows computer, `npm run package` makes the folder alone and
`npm run package:release` (clean, committed sources) the installer and the ZIP; no credentials are needed.

## Desktop automatic updates

Release packaging sets `desktopUpdates: true` in the signed app's package metadata. What an installed app finds of a
release is static files among its assets, checked by the publisher against the files they name and included in all upload and
public download checks. No mutable branch feed, update server or change to GitHub Latest is needed:

- `open-artifacts-desktop-darwin-arm64.json`, the manifest of the [code packs](#code-packs), for apps after 0.43.4. The app
  makes one update of the newest Desktop release and the newest runtime on npm, and downloads only what changed: the
  runtime, the code pack or the whole app. When it checks, what it tells the person, the order of the parts and how an
  update is finished are in the [README](README.md#desktop-application-updates).
- `open-artifacts-updates-darwin-arm64.json`, a Squirrel JSON feed of the final notarized ZIP (version, GitHub URL, byte
  count, SHA-256), for apps through 0.43.4, which always take the whole app.

Either way the whole app goes through Electron's native macOS updater: the app downloads the ZIP and verifies its size and
SHA-256, a capability-protected loopback endpoint hands only that verified ZIP over, and the updater checks integrity and
code signing again before it reports it ready. Development, ad hoc, unsupported-platform and test builds never check or
install. An older app without this updater needs one manual download of an updater-enabled release. The updater needs no
GitHub token or additional signing secrets.

A [signed rehearsal on 2026-11-25](https://github.com/JimLiu/open-artifact-update-drill-20261125-a1cd84/blob/main/verification.json)
verified anonymous GitHub downloads, actual byte progress, cancellation and partial-file cleanup, rejection of an
incorrect SHA-256 and a damaged code signature, cancellation at the unsaved-work prompt, recovery of the pending
save, native restart/installation and retained document content. The installed bytes, signature, stapled ticket and
Gatekeeper assessment matched the notarized target. The fixtures use a dedicated repository, bundle ID and profile;
they are test versions, separate from production releases. Test mode remains unable to check or install updates.

### From Open Artifact 0.19.x

Desktop apps released before the rename (Open Artifact 0.19.x) ask the releases of `JimLiu/open-artifact` for
`desktop-updates-darwin-arm64.json` and `Open-Artifact-<VERSION>-darwin-arm64.zip`, and accept only a feed whose ZIP
address is `https://github.com/JimLiu/open-artifact/releases/download/desktop-v<VERSION>/Open-Artifact-<VERSION>-darwin-arm64.zip`.
So that they keep updating:

- Each release also carries the same signed ZIP under its old name and the old feed naming it at that address
  (`writeUpdateFeed`; `validateCandidate` and the publisher check both against the signed ZIP). No later app
  reads that feed, so it never mixes with theirs.
- After the repository moved to `openartifactsai/open-artifacts`, GitHub sends the old repository's API and download
  addresses on to it. **Never create a repository named `JimLiu/open-artifact` again** (nor fork into that name): that
  ends the redirect, and every 0.19.x app stops finding updates.
- The ZIP is the same signed app (bundle ID `dev.openartifact.desktop`, same Team ID), so the native updater takes it
  as an update of the installed app.

What a person with 0.19.x sees:

1. The app finds the new version as before (after launch, every 6 hours, or Check for App Updates), downloads it with
   progress and installs it on Restart and Update or at quit. The new app takes the old one's place: the package keeps
   its file name, `/Applications/Open Artifact.app`; inside, it is Open Artifacts. Renaming the package by hand is
   fine. Installing from the new DMG instead puts `Open Artifacts.app` beside the old one, which can then be deleted.
2. At its first start, before anything opens it, `~/Library/Application Support/Open Artifact` is renamed to
   `Open Artifacts`, with a link left at the old path for older copies and for artifact apps built by 0.19.x: the
   window, the settings (`settings.json`, update preferences included) and the sign-ins are kept. If an old copy still
   runs in that folder, the new start hands over to it, as a second start does, and the rename waits for a start
   without it; a rename that fails keeps the old folder in use and is tried again next time.
3. Sign-ins and site data stay readable: a session folder made before the rename keeps using the keychain item
   "Open Artifact Safe Storage" (recorded in its `safe-storage.json`), and the partitions' folders take their new names.
4. Artifacts installed as apps stay in `~/Applications/Open Artifact Apps` and keep working; they are rebuilt and
   uninstalled there. New installs go to `~/Applications/Open Artifacts Apps`, and the old folder is removed once it
   holds no app.
5. `open-artifact://artifact/<id>` links written before keep opening their artifacts.

The compatibility code is in `src/legacy.ts`. Turning the bridge off later (`LEGACY_UPDATE_BRIDGE`) leaves 0.19.x apps
two steps: to the newest release that still carries the old files, then from there.

Before the first release under the new name, rehearse it like the drill above: a signed 0.19.x app updating to the
candidate through the moved repository, then signing in, the settings and an installed artifact app checked after the
restart. The unit tests run 0.19.2's own feed check against the release files, but not the native updater, the
keychain or GitHub's redirect.

## Local packaging and checks

Build the runtime at the repository root first:

```bash
npm run build
node scripts/build-skill.mjs
cd apps/desktop
npm run setup
npm run package                  # local ad hoc .app (on Windows: the x64 folder); no notarization credentials required
npm run test:release             # release validation unit tests, without contacting Apple
```

For a release, set `OA_MAC_SIGNING_SHA1`, `OA_APPLE_TEAM_ID`, `OA_NOTARY_PROFILE` and optionally `OA_MAC_KEYCHAIN`
to the dedicated keychain holding the identity and profile. Commit the sources first (release packaging requires a clean
checkout). Run `npm run package:release`, then
`npm run test:packaged` sequentially. `dist/release/` contains the public files; a failed notarization keeps its result
and rejection log under `dist/notary-*/`. Missing credentials, rejected notarization or failed signature/Gatekeeper
checks stop the release; they never fall back to ad hoc signing.

References: [Electron signing](https://www.electronjs.org/docs/latest/tutorial/code-signing),
[Apple app-specific passwords](https://support.apple.com/102654),
[GitHub macOS runners](https://docs.github.com/en/actions/reference/runners/github-hosted-runners).
