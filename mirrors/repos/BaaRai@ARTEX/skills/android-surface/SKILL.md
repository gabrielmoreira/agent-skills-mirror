---
name: android-surface
description: "Deterministic static surface extraction for an Android APK from an authorized target: manifest components (activities, services, receivers, providers), exported flags, intent filters and deep links, permissions, network security config, embedded hosts/URLs/secrets and native libraries, without running the app or using the network. Invoke when a task has an APK artifact and needs its attack surface enumerated or an Android testing plan."
---

# android-surface: offline APK surface extraction

`artex-android-surface` is a deterministic, offline worker helper. It reads one
APK and writes a versioned JSON document (`artex.android_surface.v1`). It never
executes package code and makes no network connections, so it runs inside the
sandbox like any other local tool.

```sh
# Run from your current working directory (the worker workspace, e.g. /workspace/i123).
artex-android-surface -o android_surface.json ./app.apk
jq '{app, permissions, components, network_security_config, hosts}' \
  android_surface.json
```

The JSON contains:

- `app`: package, versionName/versionCode, min/target SDK, debuggable,
  allowBackup, usesCleartextTraffic, testOnly, network security config ref.
- `permissions`: uses-permission entries.
- `components`: activity, activity-alias, service, receiver and provider with
  `exported` (explicit declaration), `exported_effective` (legacy default:
  an intent filter makes it exported), `has_intent_filter`, `permission`,
  provider `authorities`/`read_permission`/`write_permission`, and
  `intent_filters` (`actions`, `categories`, `data` schemes/hosts/ports/paths).
- `network_security_config`: parsed `res/xml/*` configs with base and
  per-domain cleartext flags, `trust_user_certs` (user-installed CA trust in
  base/domain config), `debug_trust_user_certs` (user CA trust under
  `debug-overrides`, active only for debuggable builds), and certificate pins.
  `insecure_config` seeds when base/domain trust user CAs, or when a debuggable
  build trusts user CAs via debug-overrides.
- `urls`, `hosts` (with `third_party: true` tagged for known SDK/analytics/XML
  hosts and the files that mention each host), `secrets` (high-confidence
  patterns emitted as redacted `preview` + `sha256` fingerprint, never raw
  values, alongside their source files), `native_libs` (paths, sizes, SHA-256),
  `assets`.
- `apk`: path, SHA-256, size.

## Workflow

1. Get the APK into your current working directory from an in-scope source,
   then hash it (`sha256sum`) and run `artex-android-surface -o android_surface.json ./app.apk`
   as above. Keep paths relative to the current directory: the sandbox rotates
   the working directory per intent and the ingest tool refuses absolute paths
   or `..` outside it.
2. Call `ingest_android_surface` with `path: "android_surface.json"`. It is the preferred path:
   it registers the app asset, registers non-third-party hosts only when they
   fall inside a declared domain/IP root, records every third-party SDK and
   out-of-scope host as a `third_party_intel` fact, and seeds frontier
   candidates with their entry vector (`activity`, `provider`, `deeplink`,
   `manifest`, `secret:<kind>`, `static:native` when `native_libs` is non-empty,
   `runtime:logging`, `runtime:storage`, `static:crypto`, `runtime:webview`,
   `static:secrets`) and `requires_device` flag. The generic app-level cells
   ensure `insecure_logging`, `insecure_storage`, `weak_crypto`, `webview`,
   `native_code` (when `.so` libraries exist) and DEX/native hardcoded-secret
   review are covered even when the static surface found no manifest artifact
   for them; a clean `secrets` list never closes `static:secrets` by itself.
   It never adds `task_scope` rows.
   - `ingest_android_surface` only needs to be run once per APK on a task. If
     the task's facts or seeded frontier cells already show this APK was
     ingested (or `ingest_android_surface` returns `already_ingested: true`),
     do not re-run `artex-android-surface` or re-ingest the same APK unless a
     new APK build (different SHA-256) appears or an app scope root was just
     added after a `frontier_skipped` result.
   - Frontier candidates are seeded only when the app package is a declared app
     scope root (`task_scope kind=app`, for example `com.example.app`; the app
     scope is coverage-only and grants no network egress) and the task is in
     coverage mode. If the tool returns `frontier_skipped`, ask the planner or
     operator to declare the app scope; do not declare it yourself for every
     host and never declare third-party packages.
   - If you ingest manually, follow the same rules: host candidates are not
     scope, third-party SDK hosts are intel only, and never call
     `add_task_scope` for every host in the JSON.
3. Dispatch intents for the seeded cells and record outcomes with
   `record_coverage`, reusing the exact seeded `surface`, `risk_area`, `vector`,
   and `actor` from the seeded coverage frontier block verbatim rather than
   inventing custom surface or actor variants (exported component/deep
   link/provider cells use `app:external` by default).
   Intent filters whose `exported_effective` is true without an explicit
   `exported` flag are especially worth checking on Android 12+ builds.
4. Use the `rea` skill (or other available static tools) to decompile the
   classes behind an interesting component; use this JSON to choose what to
   decompile instead of reading the whole APK.
5. This surface is static only. `deeplink` and `provider_access` cells require a
   device: do not mark them tested without device evidence. Anything that needs
   a live device or emulator (runtime intent delivery, provider access, WebView
   behavior, storage/crypto, root or emulator detection, TLS pinning bypass) is
   a device-required direction.

## Safety and evidence

- Do not paste secret values into notes, findings or chat; reference the
  `secrets[].sources` file and exchange evidence instead, and report a secret
  as a finding only when it is in scope and reportable.
- The JSON file stays in your current working directory; read the fields you
  need with `jq` instead of printing the whole document into context.
- Run the tool only on APKs from the authorized engagement scope.
