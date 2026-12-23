# Contributing

[中文](CONTRIBUTING.md) · [Project overview](README.md)

## No external pull requests for now

This repository currently **does not accept any external pull requests** (code, docs, configuration or templates).

- External PRs are closed automatically by the intake check, see `.github/workflows/pr-gate.yml`.
- For feature ideas, improvements or bug reports, please [open an issue](https://github.com/ccch1mneyyy/dsh-Go/issues/new/choose) with the use case and expected behavior.
- Internal PRs by the maintainer (and maintainer agents) are unaffected.

This is temporary; this page will be updated when external PRs reopen.

## Welcome

Contributions through issues are welcome — bug reports, documentation and translation improvements, tests, or plugin work. For larger changes to protocols, data formats or permissions, explain the problem and proposed approach before implementation so work can be coordinated.

## Report an issue

Use the repository's bug report or feature request template. Include the app version, OS platform and version, host connection type and minimal repeatable steps. Add a screenshot or short recording for interface issues, after reviewing and redacting private information.

For credential exposure, unauthorized access or actions, and other security issues, follow [SECURITY.en.md](SECURITY.en.md) for private reporting.

## Set up development

Follow [README.md](README.md) to prepare the toolchain and runtime. Ordinary app development does not require the maintainer's signing key, beta-channel token or production deployment credentials.

- Flutter/Dart: use the repository's Flutter version and the app's Dart SDK requirement.
- Android: use JDK 17 and match the runtime ABI to the APK flavor.
- Plugin SDK: use Node.js 22.19 or later. The SDK is used from `sdk/plugin-kit/` and is not published to npm.
- HarmonyOS: the public OpenHarmony SDK (API 26) and JDK 17 compile the ArkTS on Linux; Actions builds the Dart code on macOS. See [app/ohos/README.md](app/ohos/README.md).
- Linux desktop (x64): on Ubuntu/Debian, install `clang`, `cmake`, `ninja-build`, `pkg-config`, `libgtk-3-dev`, `liblzma-dev`, `libayatana-appindicator3-dev`, `libsecret-1-dev`, `libpulse-dev`, `patchelf`, `squashfs-tools`, and `desktop-file-utils` (or distro equivalents). Packaging automatically downloads and SHA-256-verifies Node.js `22.24.0` (`linux-x64`) and the static AppImage runtime.
- macOS desktop: a Mac (macOS 13 or newer) with a full Xcode. Packaging automatically downloads and SHA-256-verifies Node.js `22.24.0` (`darwin-arm64`, `darwin-x64`).

The bundled runtime uses DSH `0.3.0-rc.2`, with Node.js `24.22.3` on Android. Runtime builds and CI select the lock from `DSH_VERSION` in `runtime/build-runtime.sh`; `runtime/locks/dsh-0.2.1-rc.4/` and `runtime/locks/dsh-0.2.2-rc.1/` remain as baselines for compatibility tests against older hosts.

## Keep changes focused

Use one PR for one independently reviewable problem. Explain the old behavior, its trigger and the resulting behavior. Keep unrelated renames, formatting and directory moves out of the change.

- Maintain interface text in the existing Chinese and English structure. Prefer existing components and icons.
- Add tests that cover behavior changes. For text or layout-only changes, provide relevant checks or screenshots.
- When changing a client, bridge or plugin protocol, check compatibility and the callers on the other side.
- Edit generator inputs, then regenerate their outputs.
- Keep documentation and comments concise: do not commit one-off process logs, progress diaries or per-patch contract docs (record behavioral invariants in regression tests and PR notes); keep code comments focused on why, boundaries and pitfalls rather than restating code, wave tags or stale doc links.
- For new or adapted third-party content, record the project, version or commit, source files and license. Keep required attribution, license text and modification notices. Check compatibility with the destination directory's license. Moving a file does not change its license.

## Common checks

Run these commands from the repository root. Select checks relevant to your change and record the commands and actual results in the PR. If a device, asset or dependency is unavailable, say what was not run and why.

[CI](.github/workflows/ci.yml) runs these checks on PRs and `main`: a PR runs the general checks plus what it touches, a push to `main` runs everything, and `CI OK` is the result to read. CI has no devices or real accounts, so verify those separately.

On a PR the Flutter tests run as bundles, one per directory (`app/tool/bundle_tests.py`): a directory's test files are compiled once and share a process, and the shared state is reset before each file. CI runs a file that fails in its bundle once more by itself, and that result is the one that counts; a file that passes alone and fails in its bundle is named in a CI warning, and belongs in `app/test/bundle_solo.txt`. `main` still runs every file by itself.

**Flutter app:**

```bash
(cd app && flutter pub get && flutter analyze && flutter test)
```

**UI work on a phone (hot reload):** `tooling/dev-run.sh` installs the debug build over the release build already on the phone, then attaches Flutter, so pressing `r` applies a change within seconds. It uses `adb install -r` and `flutter attach` instead of `flutter run`, because a failed `flutter run` install uninstalls the app first, which erases the phone's data. Animations stutter in debug mode, so use it for layout, sizes and colours, and judge smoothness on a release build. It needs `app/android/key.properties` with the same key as the build on the phone.

**Dart packages:**

```bash
(cd packages/dsh_client && dart pub get && dart analyze && dart test)
(cd packages/dsh_remote && dart pub get && dart analyze && dart test)
(cd packages/dsh_tavern && dart pub get && dart analyze && dart test)
```

**Plugin SDK:**

```bash
(cd sdk/plugin-kit && npm install && npm test)
```

The SDK type check requires its TypeScript development dependency. That test is skipped when TypeScript is not installed. Review the output and distinguish a skip from a pass. See [SDK maintenance](sdk/plugin-kit/README.en.md) for generator and synchronization steps.

**Interface text:** edit the Chinese and English ARB files in `app/lib/l10n/parts/`, then generate and check:

```bash
python3 app/tool/l10n_merge.py
python3 app/tool/l10n_merge.py --check
```

**User guide:** edit `docs/guide/` (the HarmonyOS guide is `docs/guide/harmony/`; when a feature differs there, edit both), then synchronize the app's bundled guide skill:

```bash
python3 app/tool/guide_sync.py
python3 app/tool/guide_sync.py --check
```

**Plugin authoring skill:** edit `sdk/plugin-kit/skill/` or the relevant SDK inputs, then synchronize:

```bash
node sdk/plugin-kit/scripts/sync-skill.mjs
node sdk/plugin-kit/scripts/sync-skill.mjs --check
```

**Documentation hygiene check:** after editing docs, the architecture map or doc links in code comments, run:

```bash
python3 tooling/check_docs_hygiene.py
```

**Linux desktop (x64):** on a Linux `x86_64` host, package the single-file `AppImage` (static FUSE3 Type 2 runtime) and portable `.tar.gz` bundle with `tooling/build-desktop-linux.sh` (bundles SHA-256-verified Node.js `22.24.0` `linux-x64`, non-default desktop plugin libs, `AppRun`, `dsh-go.desktop`, and `install-linux.sh`); options include `--out`, `--format all|appimage|tar`, `--dry-run`, `--build-name`, `--build-number`, `--entry` (and `--flutter`). See `.github/workflows/desktop-linux.yml` for the Ubuntu 22.04 (glibc 2.35 baseline) CI build and verification workflow.

**macOS desktop:** on a Mac with Xcode, package `dsh-go-macos-<arm64|x64>-<version>.dmg` with `tooling/build-desktop-macos.sh` (one universal build thinned per chip, each with SHA-256-verified Node.js `22.24.0` and npm); options include `--out`, `--arch all|arm64|x64`, `--dry-run`, `--build-name`, `--build-number`, `--entry` (and `--flutter`). The signing and notarization variables are in [docs/release.md](docs/release.md). Without a Mac, push to a `macos/**` branch (or start the workflow by hand when nothing of the desktop changed): `.github/workflows/desktop-macos.yml` compiles, installs and walks through it, and keeps the disk images and pictures as artifacts.

```bash
tooling/build-desktop-linux.sh --dry-run
tooling/build-desktop-linux.sh --out dist
```

**HarmonyOS:** after changing `app/ohos/`, run the strict ArkTS compile; after changing `runtime/ohos/`, an engine patch or a HarmonyOS channel, run the full gate (inputs and results are described in [GATES.zh.md](tooling/ohos/GATES.zh.md)). HarmonyOS changes must not change Android's behavior or runtime bytes.

```bash
JAVA_HOME=/path/to/jdk tooling/ohos/check-arkts.sh --sdk /path/to/ohos-sdk/linux --hms-stubs
bash tooling/ohos/run-gates.sh --config ../gate-inputs.json --out ../gate-run-001
```

For APK validation, use the build entry point in the README. For changes to Android processes, PRoot, direct startup, phone control or update installation, record the ABI, Android version, startup mode and device used. Desktop test results do not establish device behavior.

Online checks, deployments and publishing scripts under `services/` and `infra/` are not part of routine contribution checks. When changing a companion service, confirm that tests target your own local environment; do not run examples with production credentials.

## Open a PR

Complete the default PR template in Chinese or English:

1. The problem, why the change is needed and the resulting behavior.
2. Related issues, affected modules and compatibility effects.
3. Checks actually run, their results and remaining verification gaps.
4. Before-and-after screenshots or recordings for UI changes, using test data with private content removed.
5. Sources and licenses of new content, and any notices that must be updated.

Review the diff for credentials, personal configuration, real conversations, device serial numbers, build caches and private operations notes. Review diagnostic files and logs manually as well; automatic redaction is not a guarantee.

Keep discussion focused on problems, evidence and implementation, and respect different user environments. Contributors remain responsible for understanding, validating and maintaining AI-assisted changes.
