# Troubleshooting

## Android reports a missing certificate or shows a security warning

Pause the installation and note the exact warning and APK filename. Keep your existing installation while investigating. Uninstalling removes local data.

Find the matching version on the project’s [GitHub Releases](https://github.com/ccch1mneyyy/dsh-go/releases) page. Download the APK for your device and `SHA256SUMS` from that release. Use a file manager that can calculate SHA-256 and compare the result with the entry for the exact filename. Download the file again if the values differ. If they match but Android still blocks installation, keep security protections on and report the device, OS version, download source and warning. Matching checksums only confirm that the files match.

## Why did a short message use so many tokens?

The model may also read conversation history, system instructions and tool results. Check **Context** in chat details and **Usage** for input, cache hits and output. Start a new chat for a separate task or use `/compact` to condense the current conversation. Check your provider’s bill for actual charges.

## Messages won't send, or no reply comes

Check the host status at the bottom of the chat list:

- **This phone**: open the engine page to check status and **Logs**; on startup failure, the failure card links straight to logs and diagnostics.
- **Remote host**: the remote host page offers targeted actions such as **Reconnect**, **Sign in again** or **Trust again**.
- If no model is configured, **Choose model** prompts you to enter an API key or add a provider.

Reset and uninstall both erase on-device data; you rarely need them for troubleshooting.

<!-- nav: commonSettings,phoneEngineDiagnostics -->
`Settings › Diagnostics` · [Open](dshgo://open/diagnostics)

On Android, open Diagnostics or [Voice settings](dshgo://open/voice), tap **Microphone check** and speak for 2 seconds. The check shows the recording sample rate and distinguishes missing data, all-zero samples and a detected signal. It never transcribes, saves or uploads audio. A signal confirms input only. Check the recognition service separately. Leaving the page or sending the app to the background stops the check.

Export a diagnostics bundle when reporting bugs (version, device, bounded engine logs and captured errors; not full system logs or complete crash stacks. The app strips keys and tokens, but inspect the file before sharing). Or tap **Let the AI read diagnostics** so the bundled `dsh-go-support` skill inspects a bounded snapshot and drafts an issue.

To prepare a text report, tap **Draft a GitHub issue**. The template includes the app version and platform. Edit the title, symptoms and reproduction steps, then tap **Copy**. **Copy and open GitHub** also opens a new issue in the official repository once copying succeeds. Paste the draft, review it and submit it yourself. The draft stays out of the URL. No diagnostic logs are attached and nothing is submitted automatically. Review personal details before sharing.

When the current chat is still loaded, a manual ZIP export adds its latest turn status, duration, model request count and sync state to `latestTurn` in `summary.json`. For example, `max-tokens` means the output limit was reached, `aborted` means the turn stopped and `interrupted` indicates an engine interruption. This section omits the chat ID, messages and raw host errors.

On Android, tap **Refresh** under **App process memory** to take another sample. PSS counts a proportional share of shared memory, while RSS counts it in full. Don’t add the two. When the local engine runs, the page also shows separate RSS readings for the engine and its other visible runtime processes. Shared pages can appear in multiple readings. Manual ZIP exports take a fresh sample and store available measurements in KiB under `appProcessMemory` in `summary.json`.

When you’re done with the local engine, go to **Performance** and tap **Stop local engine to free memory**. Confirming interrupts running local tasks. The engine memory setting applies to the Node old-generation heap on the next start.

If the Android layout stays offset after leaving a floating window, manually export a ZIP while the issue is still visible. Mention the window mode and whether the keyboard is open. When available, `flutterWindow` in `summary.json` records the current window size, pixel ratio, safe area and obscured insets on all four sides. Sizes are in physical pixels. It contains no screen content or history of window changes.

To investigate an Android Shell connection, check the selected channel in Phone control and export a ZIP manually. When available, `androidShell` in `summary.json` shows whether Shell is enabled. When enabled, it also records the selected channel, its current readiness, authorization or pairing status, and any known reason it is unavailable. This status is separate from the background display connection. It omits commands, output, UIDs and ports.

If a phone task stopped unexpectedly, export while the stop is still visible. `androidTaskStops` counts current stops with a known cause, grouped by user action, screen off, accessibility disconnection or a runtime change. There are no task IDs or historical records.

On Android, **App storage** adds the app size to app data. Cache is already included in app data. These figures stay on the page and out of diagnostics exports. To clear the cache, tap **Open app info** and choose the system cache option. Back up before clearing app data, which deletes local content.

### Computer Use is waiting on a remote computer

When using Computer Use over DSH Remote, you may need to confirm access to an app or system input on the computer. Check the matching chat in DSH on that computer. The prompt may be hidden on your phone and can only be answered on the computer. Allow or decline it there, then check progress on your phone.

### Crashes and automatic failure analysis

- Local records: keeps only bounded error categories, limited app source locations and voice stages (plus process-exit reasons on Android 11+), never exception bodies, recordings or chat text.
- Ask the AI: in any local chat, ask it to check the recent crash; supported versions expose a diagnostics tool to read sections on demand without manual exports or Phone control. Safe mode or older runtimes fall back to the published snapshot.
- **Automatic failure analysis** (off by default): when enabled, and only while foregrounded and connected to the local engine, sends allowlisted version, device/OS, error category, source location, voice stage and exit reason to your local model provider (model charges may apply; chat bodies, recordings, credentials, raw logs and input-method evidence are excluded).
- Boundaries: runs in a separate tool-free chat without changing your current chat, applying fixes or posting publicly; matching failures are grouped and failed attempts aren't retried automatically. Disabling it, switching hosts or backgrounding stops new requests (sent data cannot be retracted). If local records can't be read or saved, analysis pauses and offers local-only recovery that skips old failures without resending.

### Input-method or keyboard problems

On iPhone, tap an empty area of the conversation to dismiss the keyboard. This also works in an empty chat and keeps your draft.

If the candidate window stays at one edge while typing Pinyin with a physical keyboard, try the on-screen keyboard. Include the input method name and version in your report, and tell us whether the candidates follow the cursor with the on-screen keyboard.

- After reproducing the issue, tap **Capture recent events** under **System input-method diagnostics** and confirm the native prompt. It only reuses an already connected Shizuku, Sui, wireless-debugging or Root channel (configure one via **Phone-control permissions (optional)** if needed) and never requests permissions automatically or touches text inputs.
- Runs a one-time bounded read of the last 2 minutes (up to 64 show/hide or input-connection-closed events from this app), excluding typed text, candidates and raw logs (some systems return 0 matches; 0 doesn't prove the keyboard is healthy). Backgrounding, leaving Diagnostics or clearing cancels it.
- Results stay in memory and are included only when you tap **Let the AI read diagnostics** or export manually (never in automatic snapshots); clear anytime or restart to drop them (exported files cannot be retracted).

### The chat screen flickers on Android

Check whether it happens while scrolling, while a reply is appearing, or when the screen is still. In [Performance settings](dshgo://open/performance), temporarily set **Refresh rate** to **System** and compare the same screen. This setting changes the refresh rate the app requests. It leaves display brightness alone. You can restore your previous setting after the test. If you report the issue, include the device model, OS and app versions, and what changed.

If you only see flicker at low brightness, keep the same page and brightness, restore your previous refresh rate setting and try **Light** mode separately. Note which change helped and whether the flicker appears in a screen recording.

## The engine stops in the background, or notifications don't arrive

<!-- nav: commonSettings,phoneEngineKeepAlive -->
`Settings › Background running` · [Open](dshgo://open/background)

- Android (local): disable battery optimization, keep the "engine running" notification, and lock the app in Recents. After full process reclamation, a local engine with saved launch options requests restart (except manual stops or temporary env launches), without replaying interrupted commands or phone actions.
- To shut down the Android engine, tap **Stop** on the [local engine](dshgo://open/engine) page and confirm, or tap **Stop** on its persistent notification. If startup stalls, you can also confirm **Stop** on the engine page. During installation or shutdown, wait for the current step to finish. This interrupts local tasks, stops the engine and its PRoot processes, and removes the engine notification. Swiping the app away from Recents can leave the engine running. Turn off **Start when DSH Go opens** to keep it stopped the next time you open the app.
- Android enhanced keep-alive: supported versions offer separate **Silent audio protection** and **Background location protection** switches (both off by default, active only while a local task runs in the background; higher battery use, still not guaranteed against system kills). Location uses approximate access ("Allow all the time" on Android 10+; adjust via **Current status**), never stores or sends coordinates, and turning the switch off doesn't revoke the system permission.
- Android (remote): a dedicated service keeps remote connections alive without an app time limit and without starting the local engine; optional silent audio and background location protections are also off by default and never save or send coordinates.
- iOS: iOS 26 continued tasks remain the default path and can be refused or expired by iOS. Optional audio protection (plays silence, yields to calls/recording) and location protection (needs Always access, never stores coordinates) are off by default and best-effort only. Keep long tasks in the foreground or run them on a remote host.
- **Notifications**: enable the alert types you want under **Notifications** and allow DSH Go notifications in system settings; remote alerts need the app running and connected.

### Why does the weather report show the wrong city even with background location enabled on Android?

Background location protection helps keep tasks running in the background. The app does not share coordinates from this permission with the AI. A city inferred from your network address can be wrong. Name the city in your question, for example, “What's the weather in Hangzhou today?” You don't need to give a street address or enable background location to ask about the weather.

## The engine keeps failing to start

- **Safe mode**: **Automatic Safe mode** is on by default (skips plugins after two consecutive failed starts), or tap **Start in Safe mode** manually; fix the issue and tap **Return to normal mode** (Web settings changed in Safe mode aren't saved).
- Android Safe mode uses the Minimal preset by default. PTC, Standard and Creator require the plugin manager and are available in normal mode.
- On Android, if the installed engine matches the bundled version and fails to start, select **Reinstall engine only** on the error card. After confirmation, the app restores the bundled engine files and tries to start it again. Your personal settings and workspace stay in place.
- **tawcroot fast launch** (on by default) and **Direct local engine launch** (off by default): under **Developer options** in **Diagnostics** (mutually exclusive). If either fails, the app falls back to compatible launch automatically without counting as a failed start or entering Safe mode, and reports the cause (**tawcroot failed to start** / **Direct launch failed** / **Fallback reason**). To retry, stop the engine first, then re-enable the switch.
- On some devices, KernelSU `su` inside a tawcroot session may report `Bad file descriptor`. If this happens only with tawcroot, stop the local engine, turn off both fast launch options under **Developer options** in **Diagnostics**, then restart in compatible mode (PRoot). Switching launch modes does not grant Android root access.
- If the local engine starts slowly on Android, open **Developer options** in **Diagnostics** and change **Local engine startup timeout** from the default 3 minutes to 5 or 10 minutes. On the next start, the app waits that long for the engine to return connection details.
- **Tidying plugin files**: switching launch modes or upgrading may show **Tidying plugin files** once while converting hard links or old layouts into ordinary files; if storage is short it reports the deficit or uses compatible launch without losing files.

## The app can chat, but headless reports MISSING_CREDENTIAL

`dsh --profile headless` runs a standalone one-shot task without the interactive credential store or DeepSeek account service, so it does not reuse the app's sign-in or saved keys.

- The default DeepSeek API route requires `DEEPSEEK_API_KEY` (checked in order: process env → launch dir `.env` → `$DSH_HOME/.env`; an exported empty variable shadows `.env` and must be unset).
- A DeepSeek account token cannot be used as `DEEPSEEK_API_KEY`; configure an API key separately for headless, and keep real keys out of chats, issue reports and repos.
- Custom profiles and remote hosts follow their own host configuration.

## How do new chats and the web interface differ?

New chat starts another conversation on the current host. The web interface opens the host's DSH website, which also offers a new chat action. In web mode, use the two-way arrow to switch between the native app and the website. The app tries to reopen the current chat on the same host. Save any unsent drafts before switching.

The native interface offers voice input and the pet. The website uses the host's own tools and plugin interfaces. Switch back to the native interface if the website stays blank or stops scrolling. On Android you can also try updating System WebView.

## Another app gets 401 when calling the local engine

The local web token opens the engine interface and is redacted in diagnostics. There is currently no way to issue another app a revocable token scoped to one chat. For bot integrations, use a host plugin that supports the messaging platform. Keep web login links out of bots.

Local and SSH web links carry sign-in credentials. The app supplies them when it opens the page. If the page requires a newer browser engine, update Android System WebView or switch to the native interface. To transfer files on Android, enable workspace sharing in the [local engine settings](03-engine-hosts.md) and use a file manager that supports the Storage Access Framework. See [Connectors & MCP](08-plugins.md) to check server and tool status on the current host.

## Phone control doesn't work

The top of the Phone control page states what is missing:

- The switch is off, or the local engine isn't running;
- You're on a remote host (switch to **This phone**), the local runtime isn't installed, or Safe mode is active;
- Android Accessibility is off (tap **Turn on**; sideloaded APKs must allow restricted settings first).

Screen off, locking the phone, or 3 idle minutes without a phone action ends the task. See [Phone control](04-phone-control.md).

## The floating bar is in the way

Drag the bar to the left, center or right at any height, drag it off a side edge to shrink it to a ball, or tap the icon at its left end (or **Shrink to a ball** in the expanded card). To let it fold away automatically, turn on **Collapse when idle** (off by default) under the floating bar settings so an idle capsule shrinks to a ball on its own; idle balls fade and tuck half off-edge, and you can lower **Idle opacity** further.

## The pet is gone

- Not in chats: if set to **None**, pick a pet again; if hidden for an hour, tap **Show now**.
- Not outside the app: verify **Show outside the app** is on and overlay permission is granted. **When to show** defaults to **When active** (hides after 5 quiet minutes); if hidden for today, tap **Restore** on the pet page. It also hides while the app is in the foreground or during phone control.

See [Pets](06-pets.md).

## A plugin is installed but doesn't show up

Ensure the plugin is enabled and restart the engine if prompted. Native UI requires the dsh-go bridge (built into the local engine, usually absent on remote hosts, and not shown over DSH Remote); also check whether a display slot was turned off in the plugin's details. Panels without native UI appear under Plugins in All features; see [Plugins](08-plugins.md).

## What the app sends

<!-- nav: commonSettings,hubPrivacy,usageStatsTitle -->
`Settings › Privacy and sharing › Send anonymous usage stats` · [Open](dshgo://open/usage-stats)

Anonymous usage statistics are on by default (toggle on the welcome screen or here anytime) and send at most one daily summary for prior days, keyed by a random ID rotated every 90 days:

- Included: app and OS versions, CPU architecture, phone brand and model, vendor OS version, app language, local engine launch mode; daily counts of messages, voice inputs (excluding voice calls), phone control tasks, generations, shares, installed plugins, tavern messages, companion room visits, connected voice calls, and provider-reported input/output token totals (never estimated). While on, installing a plugin or Workshop item also sends one anonymous, deduplicated install count signed with a separate device key to power market rankings. Android also summarizes daily foreground activity, first collection date, feature outcomes, and system-confirmed crashes/ANRs (cannot measure live online users).
- Never included: accounts, API keys, chats, character cards, files, prompts, host addresses, specific model names, or device IDs like phone number or IMEI.
- When turned off: stops feature, install and model stats and deletes unsent local data; Android still reports one content-free anonymous daily-activity count. Reports already received by the server cannot be withdrawn.

## Local text recognition and Google ML Kit

<!-- nav: commonSettings,hubSettingsPhoneControl -->
`Settings › Phone control`

- Android Phone control uses bundled Google ML Kit Chinese text recognition (`com.google.mlkit:text-recognition-chinese:16.0.1`) by default; turn it off under **More settings** -> **Text recognition**. Recognition runs on device and never sends screenshots or text to Google (they may be sent to your configured model), while Google's SDK collects device model, app version and timing telemetry independently of the anonymous stats switch above.
- Turning it off prevents new recognition or SDK initialization (in-flight work may finish), without uninstalling the SDK or clearing prior SDK stats.
- DSH Remote's pairing QR scanner also initializes the shared ML Kit SDK on demand when opened, independently of Phone control; use account sign-in if you prefer not to use QR scanning.
- See [Google ML Kit terms](https://developers.google.com/ml-kit/terms) and [Android SDK data disclosure](https://developers.google.com/ml-kit/android-data-disclosure).

## The guide doesn't match what I see

Check the app version under **Version** in Settings and compare it with the version in the [guide index](../README.md). The app is always right.
