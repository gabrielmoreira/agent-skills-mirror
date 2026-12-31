# Reporting security issues

[中文](SECURITY.md)

Keep exploit details, credentials, private keys, real user data and complete diagnostic archives out of public issues, comments and pull requests.

## Report privately

Open this repository's [Security Advisories](https://github.com/ccch1mneyyy/dsh-go/security/advisories) page:

- If **Report a vulnerability** is available, use it to submit a private report.
- If it is unavailable, open an issue asking only how to contact the maintainer privately, then wait for a private contact route. Do not describe the vulnerability, attach reproduction data or identify an affected deployment in that public issue.

A `SECURITY.md` file does not enable GitHub's private vulnerability reporting feature. Confirm that you are using a private reporting form before submitting details.

## What to include

- App version, build number, and relevant engine or plugin versions. Include a commit for source-level reports.
- Android version, ABI, and whether the connection is local, SSH or DSH Remote.
- Impact, preconditions and minimal reproduction steps.
- A reproduction using fictional content, test accounts or synthetic fixtures, plus only the necessary redacted logs.
- What you have and have not verified, including results from other versions if available.

Real API keys, SSH private keys, login tokens and links granting access to private conversations are not required. If your own credentials have been exposed, revoke or replace them with the relevant service first.

## Scope and testing boundaries

Reports may cover the app, Dart communication packages, bundled bridge, runtime patches and companion services in this repository. Examples include credential exposure, unauthorized file access, approval bypasses, unauthorized phone actions and sharing access-control problems. For third-party dependency issues, identify the component and pinned version.

Reproduce issues only with your own devices, accounts and data, or in environments where you have authorization. Do not access other people's content, perform destructive actions or disrupt live services to validate a report. This policy does not authorize testing third-party services.

The local engine can execute tools and load plugins. Running the engine on the phone does not mean model requests stay on the device. See the [user guide](docs/guide/README.md) for permissions, model data and usage statistics.

## Managed credentials and additional costs

In the bundled DSH engine, the [bridge](runtime/bridge/dsh-go-bridge/lib/tool-access.js) denies built-in file tools direct access to the active local credential file. Configured providers can still authenticate through the credential service. The check covers explicit local file targets. It cannot isolate shell commands, recursive directory searches, third-party plugins or external agents.

File and command permissions do not authorize spending. The engine instructs the model to obtain consent before additional paid API calls and to identify the provider, model, quantity and estimated cost, including when the price is unknown. [Media tools](runtime/media/dsh-media/src/index.js) ask for separate host approval with the output count and, where applicable, duration, dimensions or quality. A local budget reservation cannot cap the provider’s bill. Other calls depend on the tool and provider. Set model restrictions and spending limits with the provider where available.

## Android permissions, scripts and updates

- **Device control.** The [phone control guide](docs/guide/en/04-phone-control.md) describes each grant. With phone control on and `WRITE_SECURE_SETTINGS` granted, [`A11yKeeper`](app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/phone/a11y/A11yKeeper.kt) tries to add a missing service back to the enabled list, including after manual removal in Android settings. To stop restoration, turn off phone control in the app first, then disable the system service and revoke the relevant grants. Shizuku, notification access and screen projection have separate grants. Screen contents and notifications shared with the [companion](docs/guide/en/19-companion.md) may be sent to the selected model.
- **Tavern scripts.** [`isSPresetBootstrap`](packages/dsh_tavern/lib/src/spreset/config.dart) normalizes two known `regex_bind/inject.js` URLs to a string containing `jnai2d9kgnbs6xzx5c.com` before hashing the entire bootstrap script. This comparison uses local text only. [Native mode](packages/dsh_tavern/lib/src/engine_script_library.dart), the default, skips matching bootstraps. This rule excludes external mode and modified scripts that no longer match. With scripts and networking allowed, imported content can run in the Tavern web view and access the network. The hash does not authenticate code served remotely. Import only trusted content or disable scripting and networking in [Tavern settings](docs/guide/en/13-tavern.md).
- **Network and updates.** [`dsh-market-pro.com` and `api.dshfind.com`](app/lib/state/plugins/plugin_market.dart) provide third-party plugin catalogs. The first is selected by default. [`go.chimneys.ai` and `dl.chimneys.ai`](app/lib/update/update_config.dart) serve releases and updates. Public builds may fall back to GitHub download proxies such as `ghfast.top` or `gh-proxy.com`. The [downloader](app/lib/update/downloader.dart) checks SHA-256. The [installer](app/android/app/src/main/kotlin/io/github/ccch1mneyyy/dsh_app/update/ApkInstaller.kt) checks package identity and signing against the installed app. Verify the source and signer independently on first install. Pause installation if the system shows a security warning.
- **Local runtime and builds.** The Linux environment executes programs from app-private storage, so the [Android build](app/android/app/build.gradle.kts) keeps `targetSdk = 28`. [Android 10](https://developer.android.com/about/versions/10/behavior-changes-10) restricts this for apps targeting API 29 and above. The `--remote-only` option omits runtime assets. Check the APK manifest separately for declared permissions. The separate `--remote-chat` build also removes declarations for phone control, screen capture, reading notifications, overlays and APK installation. It shares code with the full app and retains remote host access, camera and microphone support. Check which hosts you connect to and the permissions you grant. Follow the [build instructions](CONTRIBUTING.en.md) to inspect the matching tag’s [dependency locks](runtime/locks/), [patches](runtime/patches/series) and [release checksums](docs/release.md).

## Handling and disclosure

Use the private channel to discuss reproduction, impact and fix validation, then coordinate public disclosure with the maintainer. Identify affected versions in the report. This policy makes no fixed response-time, repair-deadline, bounty or long-term version-support commitment.
