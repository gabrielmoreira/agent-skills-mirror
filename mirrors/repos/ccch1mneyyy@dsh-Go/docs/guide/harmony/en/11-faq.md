# Troubleshooting

## Messages won't send, or no reply comes

Check the host status at the bottom of the chat list:

- **This phone**: open the engine page to check status and **Logs**; on startup failure, the failure card links straight to logs and diagnostics.
- **Remote host**: the remote host page offers targeted actions such as **Reconnect**, **Sign in again** or **Trust again**.
- If no model is configured, **Choose model** prompts you to enter an API key or add a provider.

Reset and uninstall both erase on-device data; you rarely need them for troubleshooting.

<!-- nav: commonSettings,phoneEngineDiagnostics -->
`Settings › Diagnostics` · [Open](dshgo://open/diagnostics)

Export a diagnostics bundle when reporting bugs (version, device, bounded engine logs and captured errors; not full system logs or complete crash stacks. The app strips keys and tokens, but inspect the file before sharing). Or tap **Let the AI read diagnostics** so the bundled `dsh-go-support` skill inspects a bounded snapshot and drafts an issue.

### Crashes and automatic failure analysis

- Local records: keeps bounded error categories and voice stages, and reads up to the latest 8 system-recorded crash/freeze events on next launch, never exception bodies, recordings, chat text or full crash stacks.
- **Automatic failure analysis** (off by default): when enabled, and only while foregrounded and connected to the local engine, sends redacted version, device/OS, error category, voice stage and exit events to your local model provider (model charges may apply; chat bodies, recordings, credentials and raw logs are excluded).
- Boundaries: crash analysis waits until the app reopens and connects; it runs in a separate chat without switching your current chat or applying fixes (tap **View latest analysis conversation** to read). Disabling it, switching hosts or backgrounding stops new requests (sent data cannot be retracted).

### The keyboard covers the input

After reproducing the issue, tap **Export recent keyboard geometry** under **This app's keyboard geometry**. It captures only the last 120 seconds of keyboard show/hide, height and avoid-area records for this app's main window (up to 64 entries), with no typed text and no system input-method logs. Share it with the AI or attach it alongside a diagnostics bundle.

## The engine stops in the background, or notifications don't arrive

<!-- nav: commonSettings,phoneEngineKeepAlive -->
`Settings › Background running` · [Open](dshgo://open/background)

- Local long-running task protection (off by default): the system may suspend the app soon after it leaves the screen. When on, the app requests continuous execution only while a local task runs and this build has system eligibility, reporting the real status; missing permissions, restricted signing eligibility or unsupported modes show the next step (notification settings cannot grant restricted signing eligibility). The system can still refuse or revoke it; local protection uses neither silent audio nor location.
- Remote silent audio protection (off by default): applies only to remote connections without starting the local engine; requests a background audio task (may increase battery use and can be revoked by the system). HarmonyOS does not request location for remote keep-alive.
- Reliable runs and alerts: keep long tasks on screen or run them on a remote host; HarmonyOS has no battery-optimization or lock-in-Recents settings. Notifications and on-device automations only fire while the app is running; alerts also require enabling them under **Notifications** and in system settings.

## The engine keeps failing to start

After several unclean exits in a row, the engine waits for you instead of auto-starting. The failure card offers:

- **Restore configuration**: rolls back plugins and settings to the last good run (two uninterrupted minutes), leaving the engine version, chats and automations intact; hidden if no good snapshot exists or nothing changed.
- **Enter Safe mode**: starts with bundled defaults and skips installed plugins while keeping chats; fix the issue and tap **Return to normal mode** (Web settings changed in Safe mode aren't saved).
- **Retry**: tries starting again with the current configuration.

If the engine already started during this app session, restoring or entering/leaving Safe mode reopens the app (the dialog notes this). You rarely need reset or uninstall to troubleshoot.

## The app can chat, but headless reports MISSING_CREDENTIAL

`dsh --profile headless` runs a standalone one-shot task without the interactive credential store or DeepSeek account service, so it does not reuse the app's sign-in or saved keys.

- The default DeepSeek API route requires `DEEPSEEK_API_KEY` (checked in order: process env → launch dir `.env` → `$DSH_HOME/.env`; an exported empty variable shadows `.env` and must be unset).
- A DeepSeek account token cannot be used as `DEEPSEEK_API_KEY`; configure an API key separately for headless, and keep real keys out of chats, issue reports and repos.
- Custom profiles and remote hosts follow their own host configuration.

## System actions don't work

The top of the System actions page shows the current state:

- **On, waiting for the local engine**: start the local engine first;
- **On, works once you're back in DSH Go**: background apps aren't allowed to run these, so return to DSH Go;
- **On, can't connect right now, retrying**: wait a moment;
- **Not available in this version**: this build does not include system actions;
- **You're connected to a remote host**: switch to **This phone**.

If the AI reports unsupported: screen reading, tapping inside other apps, reading the clipboard, finding apps by name and SMS are unavailable; alarms and timers require a build with system reminders. See [System actions](04-phone-control.md).

## The AI says gh, python3 or pip isn't available

<!-- nav: commonSettings,linuxTitle -->
`Settings › Linux environment` · [Open](dshgo://open/linux)

On HarmonyOS's local engine, these commands rely on the Linux environment (see [Engine and remote hosts](03-engine-hosts.md#linux-environment)). Check the page status:

- **Off**: turn on **Turn on Linux** and wait until first-time setup finishes before retrying (commands fail immediately rather than queuing during setup).
- If you see `ERR_OHOS_LINUX_ASSETS_UNAVAILABLE`, the app package lacks usable Linux components. Use a build that includes them and keep your existing Linux data.
- Engine not running: start the local engine first; if asked to reopen the app, tap **Reopen app** or restart manually, then turn Linux on.
- If a clean shutdown could not be confirmed, turn off Linux to stop automatic recovery attempts. The disk is still there. Avoid reinstalling if you need the files inside Linux.
- Existing Linux data incompatible (often after an app update): tap **Reinstall Linux** (clears packages inside Linux, keeps workspace files), then turn on **Turn on Linux**.
- **Failed** or an error code: include the code and a diagnostics bundle when reporting.
- Linux busy: only one command runs at a time; a plugin's persistent Python service occupies it, so disable that plugin or try later.
- Slow or failing downloads: configure **Network proxy** on the same page.

When connected to a remote host, these commands run on that host regardless of this switch.

## The pet is gone

- Not in chats: if set to **None**, pick a pet again; if hidden for an hour, tap **Show now**.
- Not outside the app: HarmonyOS does not support floating pets outside the app; pets stay inside the app.

See [Pets](06-pets.md).

## A plugin is installed but doesn't show up

Ensure the plugin is enabled and restart the engine if prompted. Native UI requires the dsh-go bridge (built into the local engine, usually absent on remote hosts, and not shown over DSH Remote); also check whether a display slot was turned off in the plugin's details. Panels without native UI appear under Plugins in All features; see [Plugins](08-plugins.md).

## What the app sends

<!-- nav: commonSettings,hubPrivacy,usageStatsTitle -->
`Settings › Privacy and sharing › Send anonymous usage stats` · [Open](dshgo://open/usage-stats)

Usage statistics aren't sent on HarmonyOS for now. The switch stays off and locked, and neither the welcome screen nor upgrade notices offer it.

## The guide doesn't match what I see

Check the app version under **Version** in Settings and compare it with the version in the [guide index](../README.md). The app is always right.
