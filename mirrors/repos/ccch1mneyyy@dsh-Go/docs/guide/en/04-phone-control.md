# Phone control

Let DSH read the screen, tap and type to get things done on your phone. Pause or stop it anytime. Phone control works only with this phone's engine and isn't loaded in Safe mode.

## iPhone / iOS

<!-- nav: commonSettings,hubSettingsPhoneControl -->
`Settings › Phone control` · [Open](dshgo://open/phone)

iPhone uses its local developer connection (CoreDevice by default) — it does not use Android accessibility, Shizuku, ADB or Android's background display.

Setup:

1. Enable Developer Mode and keep the iPhone unlocked. Separately connect a VPN that routes traffic for `10.7.0.1` back to this iPhone.
2. Import a Remote Pairing file under local connection settings (migrate an older file if present, then choose whether to keep it on this phone or use it once). Without one, generate it over USB with a computer first — a normal USB trust record or Apple ID cannot replace it; see the [pairing guide](https://github.com/ccch1mneyyy/dsh-Go/blob/main/tooling/ios/phone-control/PAIRING-WINDOWS.md).
   If the file picker does not respond, expand **Can’t select a pairing file?** In Files, copy the pairing file to the **DSH Go** folder under “On My iPhone” or “On My iPad”. Name the copy `pairingFile.plist`. Return to this page, tap **Move** and choose how to store it. The copy is deleted after a successful move. Keep the original private because it contains credentials.
3. Turn on the developer connection and run a check. This verifies pairing and basic service access without reading the screen, listing apps or opening one. Diagnostics use the connection state already observed by the setup page without running another check. If **Working…** hangs, tap **Cancel** and check the loopback VPN before trying again. Prepare a developer image only when one is actually missing.

   For an incomplete disk image, use **Download image cache first** again. The download verifies each file and reuses valid ones. If verification fails during mounting, only the affected image variant is cleared once identified. Other variants stay intact. If an image operation fails, tap **Copy** next to its error code. Only the code is copied. If the clipboard is awaiting restoration, resolve that prompt first.

Importing a pairing record and turning on the developer connection do not create a VPN profile. Whether you use LocalDevVPN or another option, confirm that it supports loopback. A direct or proxy rule for `10.7.0.1/32` alone does not send traffic back to your phone.

If the check fails after switching between Wi-Fi and cellular, reconnect the loopback VPN on the current network and check again. A cached or mounted image does not establish that the local service is reachable. You can skip downloading it again. If the check reaches the local service, verify the pairing record. If pairing was already verified, keep the phone unlocked and check Developer Mode and the local connection. After an app list or screen read times out, the next operation can reconnect once the previous connection has closed. Check what happened on the phone before repeating an action.
4. Pet PiP is optional and off by default; phone tasks request system continued execution when leaving the foreground, with background time managed by iOS.

Behavior and limits:

- Screen reading and input: CoreDevice uses on-device OCR on screenshots, and the connection check reports whether tapping and typing are supported (reading a screen or opening an app does not guarantee input). If CoreDevice input is unavailable, stop, take over manually, or use optional XCTest enhancement with a signed PhoneRunner (if already enabled, ask DSH to read the screen again rather than toggling it; confirm Enable UI Automation only in iOS's own passcode sheet). Dispatched or uncertain actions are never replayed through another backend.
- Consent and safety: approve a phone task once in DSH Go for up to 30 minutes (including sleep); ordinary reads, app opens, taps and scrolls in that task don't prompt again until pause, stop, disconnect or completion. Passwords, verification codes and payments always stay with you; text on screen or web pages is data, not authorization.
- Target and return: open the target app explicitly before acting. Pet PiP requests capture protection, though you should still move it if it covers target content. With **Back to DSH Go when done** on, finishing tries to return via the active connection; open DSH Go manually if disconnected.

The accessibility, floating bar, non-disruptive mode, phone skills and lifted-limits sections below apply to Android.

## Turn it on

<!-- nav: commonSettings,hubSettingsPhoneControl -->
`Settings › Phone control` · [Open](dshgo://open/phone)

1. Turn on the switch at the top. The first time, you'll see what's read and where it goes; tap **Agree**. Turning it on or off restarts a running engine, interrupting any reply in progress.
2. Under **Setup**, tap **Turn on** next to **Accessibility service**, and turn on "DSH Phone Control" in Android's accessibility settings. If the switch won't turn on for a sideloaded app, tap **Accessibility switch disabled?** for brand-specific steps to allow restricted settings.
3. Tap **Turn on** next to **Notifications** and allow notifications in App info. Approvals and the stop button need them.
4. Tap **Read current screen** to see what DSH can read. This reading stays on your device. If accessibility is on and confirmation notifications are available but the service still appears disconnected, tap here to recheck the connection.

On Xiaomi devices, tap the disabled service switch once and acknowledge the restriction. Choose your version in the guide. On HyperOS 4, look under Accessibility → Downloaded apps, then allow restricted settings in App info → ⋮. On HyperOS 3, try App info → Permissions → ⋮ → Allow app to get permissions. Older MIUI versions may use Advanced settings.

If the current local chat needs to read the screen and Accessibility is disconnected, a notice appears above the composer. Tap **Open accessibility** and turn on the service in system settings. When you return, DSH checks again and hides the notice once connected. You can also dismiss the notice and set it up later.

After you turn on Accessibility, Android may need a moment to connect the service. Tap **Refresh status** at the top to check the connection without reading the screen or changing permissions. Tap **Open settings** if the service remains disconnected. If asked to check confirmation notifications, review the app’s notification settings and pop-up alerts for phone control confirmations. If the switch turns itself off, check system security notifications. If Phone control can’t reach the local engine, check its startup logs.

If the service is connected but reads zero controls, compare several ordinary screens. An app may expose no controls on some pages. Choosing **As usual** cannot change that. If several screens are affected, check whether another accessibility service, such as a stylus service, is interfering. You do not need to grant another app control of your device to troubleshoot this. Recognized text alone does not mean that the page exposes controls.

During a task, text on the screen is sent to the model you chose; with a vision model, a screenshot may be included. Bank card and ID numbers are masked first.

Turning **Phone control** off removes phone actions from the tools available to regular chats. Calls to cached tools are also rejected. Diagnostics and separate Companion permissions are unaffected.

## Restore accessibility automatically

<!-- nav: commonSettings,hubSettingsPhoneControl,a11yRestoreTitle -->
`Settings › Phone control › Restore accessibility automatically`

Expand **More settings** and open this row, read the explanation and tap **Authorize and enable**. A connected Shizuku, Sui, root or self-ADB channel can grant permission (the page says which one it will use). If neither is available, follow the setup page or copy the displayed command and run it once on your computer. Restoration requires both the in-app phone-control switch and the system permission.

The copied command targets the Android user running this app, including a separate profile. Android may still restrict grants in that profile.

With permission granted and the service connected, tap **Disable DSH accessibility and pause restoration** and confirm. This stops tasks that rely on the service. Other accessibility services stay on. When ready, return here and tap **Restore DSH accessibility**.

On Android 12 and 13, setup opens the **Android Shell** page. Set up Shizuku or pair self-ADB there, then return to **Restore accessibility automatically** and tap to grant permission. You can leave Android Shell off. No background display is required.

When authorizing through Shizuku (including Sui) or self-ADB, the app checks whether the permission was actually granted. It distinguishes an authorization request that could not be completed through the channel, an explicit system denial, and an acknowledged request that still left the permission ungranted. An explicit denial is not reported as an ADB disconnection. A temporary Shizuku or self-ADB authorization connection may close normally afterward; that alone does not mean the attempt failed. If the system denies permission, using the computer command is not guaranteed to succeed.

When phone control is on and permission is granted, DSH Go tries to add its service back if it disappears from Android’s list of enabled accessibility services. The system master switch and other services stay unchanged. To stop phone control, turn off the switch in DSH Go.

An enabled but disconnected service means Android lists the service but has yet to connect it. DSH Go waits briefly and leaves the switch alone. If it stays disconnected, open system settings from **Setup** or **Restore accessibility automatically**, turn “DSH Phone Control” off and on, then return and check the connection. If that fails, export diagnostics and note the device model, Android version and time of the failure.

After a system force-stop, reopen DSH Go. As long as its service is missing, the app gradually increases the interval between attempts to about ten minutes. This permission cannot keep the app running indefinitely or fix system binding failures or service crashes.

## Android Shell (separate authorization)

<!-- nav: commonSettings,hubSettingsPhoneControl,androidShellTitle -->
`Settings › Phone control › Android Shell`. Expand **More settings** on the Phone control page to find it. This is off by default. Enable Phone control, then read and accept the separate Shell risk notice. Commands run in Android `sh` on this phone, independently of Ubuntu bash. You do not need Accessibility, the background display or Android 14.

- Shizuku: install and start Shizuku yourself, explicitly request authorization here, then connect. The actual service identity may be shell (UID 2000) or root (UID 0); check the status and each command confirmation.
- **Self-ADB**: enable Wireless debugging in Android Developer options, open its pairing-code dialog, and enter the six-digit code and pairing port here (or use discovery). Connect after pairing. The connection port differs from the pairing port; leave it blank to discover a local endpoint. If your device does not offer a pairing code, you cannot use this pairing method. A connection port cannot replace the code. Pairing codes are not saved or logged. This feature does not contact other devices.
  If the system offers no pairing code, neither the notification nor manual entry can complete pairing. To control the main screen, return to **Phone control** and use the authorized accessibility service.
- **Root** appears only when the local Root plugin is enabled and the channel is available. Select Root, review the risk notice, turn on Android Shell and tap **Connect the Root channel**. Your root manager may request authorization. Check that the connection reports UID 0. Disabling or removing the plugin makes this channel unavailable.

Both Android Shell and **Non-disruptive mode** accept a port number or a pasted `IP:port` or `[IPv6]:port` in the local ADB port field. The app uses only the port and always connects to this phone. Use the pairing dialog’s port to pair and the port on the main Wireless debugging screen to connect.

If the app cannot send a permission request, check that Shizuku is running, then request permission again. You still need to approve the prompt.

Even after authorization, Android Shell waits for Shizuku to start its user service. A timeout at this stage means the command has not started. Check the failure reason in settings. Repeated timeouts can indicate a system compatibility issue.

By default, each `android_shell` command opens a native confirmation card. Check the full command, channel and actual UID. **Allow once** approves only that command. **Allow this turn** also approves later commands on the same channel with the same UID until the turn ends. That approval does not cover a different channel, a different UID or a new turn. **Cancel** drops only the current command. Do not reword it or switch channels to bypass the decision.

Screen control exemptions and **Always allow** do not apply to Shell. System, background display and accessibility recovery permissions do not authorize arbitrary commands. App rules cannot limit every Shell operation.

If the floating card is unavailable while you are using DSH Go, look for a confirmation dialog in the app. If the app is in the background or the dialog cannot open, check your phone’s notifications. If the confirmation prompt is unavailable or times out, the command does not run. Return to the app and check notification access and the phone control status before making a new request.

The default command deadline is 30 seconds, with a 60-second maximum. Commands are limited to 2048 UTF-8 bytes, with a shared 64 KiB text-output cap and explicit truncation. Results include the actual exit code, stdout, stderr and timeout/cancellation status. Output goes to the current model: do not run commands that print secrets, login state or other content you do not want sent. Interactive terminals, binary transfer and persistent background jobs are not supported. Ubuntu paths, working directories and environment are not inherited.

**Stop Android Shell** cancels commands. Turning off Phone control, ending the task, turning off the screen or stopping the engine also invalidates execution. Cancellation attempts to terminate the owned process group; it cannot undo changes or requests already sent to Android services, nor guarantee cleanup of scripts that deliberately detach from the group. After timeout, disconnection or an unknown result, inspect the outcome rather than automatically retrying or replaying through another backend. This is not a sandbox: shell is not root and cannot arbitrarily read other apps’ private data.

## Ask DSH to do something

Go back to a chat and say what you want done. While a task runs:

- Keep the screen on and unlocked. Turning the screen off stops the task.
- Passwords, verification codes, payments and system settings are up to you (unless you turn them on under Lift limits below). When a step needs you, **Your turn** appears; tap **Continue** when you're done. When one of these rules is the reason, the card's title says so, like **Passwords and codes are yours to enter** or **System settings are yours to change**.
- A phone task in chat ends with the turn. For legacy tools, the task ends when the last client using it disconnects. The screen is released after any ongoing operation finishes. An unpaused legacy task also ends after 30 idle minutes with no operation in progress.

When another chat holds the main screen or target app, the new operation waits up to 30 seconds. The Phone control page shows the waiting task and the resource it needs. If the resource stays busy, the operation does not run. Read the screen again before continuing the original task.

If accessibility disconnects, check the service in system settings. If a task ends without confirming that its resources were released, find the task on the Phone control page and tap **Retry cleanup**. Operations that need the same resource still wait.

Typing replaces the entire field. Splitting a long passage into several requests leaves only the last part. The limit per request is 8,192 UTF-16 code units on the main display and 500 on the background display. Some emoji use two or more units. Apps may impose smaller limits. If a form draws its own controls, the field cannot be verified or the text read back differs, check the current contents before finishing by hand.

Alarms, events, maps and sharing don't need the accessibility service.

## Skydive live phone control

Open **Phone control** → **Skydive** → **Realtime service**. Keep ChatGPT as the default or enter the full HTTPS session URL of a trusted Skydive service and a separate API key. Leave the model ID empty to use the selected speed preset. Review the destination and tap **Trust and enable**. This choice applies to live sessions and phone tasks that prefer Skydive. Review control permissions after switching. Switching back to ChatGPT keeps the gateway settings until you confirm deletion.

The service receives the selected screen, task instructions and any enabled microphone audio. It can request phone actions. Changing the URL requires entering the key again. Saving only checks the format on this device. The connection test in advanced options starts a WebRTC session and may incur charges. The service must support the Skydive handshake, H.264 video and control commands. A chat or speech endpoint alone cannot do this.

## Floating bar

When a task starts, a floating bar appears at the top center and a light band runs around the screen edge. The bar has three shapes, switches only when tapped by default, and closes when the turn ends:

- Capsule: shows the active app icon on the left, the current step and elapsed time in the center, and **Pause** (becomes **Continue** when paused; hold 1 second to stop) plus **Back to DSH Go** on the right. Drag to reposition, or drag off a side edge to shrink into a ball. During a multi-step plan on Android, action updates include the step number and total, such as `2/3`.
- Card: tap the capsule text to expand the two latest assistant updates and actions in this turn, type a steer, or tap **Shrink to a ball** / **Stop**; tap the text again to fold.
- Ball: tap the app icon on the capsule or **Shrink to a ball** in the card; fades and tucks half off-edge after 3 seconds idle. Tap to open, or hold 1 second to stop.
- You can see progress in the island or a status bar chip on devices that support Android Live Updates or Xiaomi Focus notifications. Expand it for **Pause** and **Stop phone control**. Turn off **Show in the system island** if you prefer the steps card.
- Background preview window: in Non-disruptive mode with **Live background preview** on, a small view-only side window replaces the bar (no edge glow). Tap the picture to switch between preset sizes, or pinch with two fingers to set a size the window will remember. Drag with one finger to change sides, or minimize to a ball (hold 1 second to stop). In the preview dialog on the Non-disruptive mode page, pinch to zoom and drag to inspect details. These gestures only move the local preview and never send taps or swipes to the background screen.

When approval is needed, the capsule says "Waiting for you below" and the confirmation card appears at the bottom.

If a handoff card covers a button you need, tap **Hide details**. The card moves to the top and **Stop** stays available. DSH keeps waiting while the original timer runs. When you're done, tap **Show details**, then **Continue**.

If the overlay is unavailable, the in-app handoff dialog appears at the top and asks Android to hide the keyboard. Tap “Hide details” to collapse the dialog. The timer keeps running and Stop remains available. Tap “Show details” to see Continue again. Even when collapsed, the dialog blocks taps on the page behind it.

If the card does not respond, wait for it to settle, move other floating windows away and tap the button yourself. **Continue** tells DSH you have finished this step. You can also stop the task on the Phone control page.

Expand **More settings** on the phone control page, then adjust it under **Floating bar** (shown once phone control is on):

- **Idle opacity**: how far the ball fades after 3 seconds untouched, 30% to 100%, 70% by default. A touch brings it back; the capsule, the card and anything waiting for you stay solid.
- **Screen edge glow**: on by default. Turn it off to remove the light. With **Only during actions** on, the light goes out while DSH thinks, pauses or waits for you.
- **Action cursor** is off by default. Turn it on to see where AI taps, holds and swipes on the main screen. The cursor lets touches through and hides during screen captures.
- **Collapse when idle**: off by default, so the bar folds only when you tap it. Turned on, the card closes after a few untouched seconds and the capsule then shrinks to a ball, opening by itself when you need to approve something.
- **Show in the system island** is on by default. If the floating bar still appears on vivo OriginOS or another system, tap **Check live activity settings** to review notification channels and permissions. The app checks again when you return. If there is no shortcut, open **Notifications** in the app and check **Live activity**. If the system offers a Live Updates permission page, you can set your preference before granting access. The floating bar stays in use until notifications are allowed and live activities are enabled and permitted. The system chooses how to display them.
- **Back to DSH Go when done**: on by default. When the reply ends and the app is in the background, it tries to bring you back to that chat. On Android, automatic return keeps the call on screen even if it starts while the app is coming back. Tapping a notification still opens the chat. If the system blocks background windows, use the notification. See Confirmations and return below.

Whatever the settings, the bar closes when the reply ends.

## Stop

- Hold the pause key on the floating bar for a second, or hold the ball for a second; the open card also has **Stop**.
- **Stop** on the "Operating your phone" card on the phone control page.
- **Stop phone control** on the engine notification. **Stop engine** on the same notification stops the whole engine.

Stopping cancels the remaining phone actions for this turn. **Cancel** on a confirmation card cancels just that action. If the screen turns off or the device state changes, the stopped task card shows the cause when known. Check the current screen and the last completed step. **Allow phone control again** lets this chat request further actions without replaying previous ones.

## Confirmation

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneConfirmTitle -->
`Settings › Phone control › Confirmation` · [Open](dshgo://open/phone-confirm)

- **Always ask** (default): asks before entering a new app or performing real outgoing sends, deletions or payments (ordinary search submissions don't prompt repeatedly).
- With **This task**, choose **Allow this turn** on the card to skip prompts for the remaining ordinary actions this turn. Approval expires when the turn ends or you stop the task.
- **Always skip** skips prompts for ordinary actions. You will be asked to confirm before enabling it.

On Android, a screenshot may be visible even when the system cannot read the controls on the page. In that case, each available coordinate tap, long press or swipe needs separate approval, even with **This task** or **Always skip**. If the only approval option is **Allow once**, it covers just that step. The target is checked again after approval. If the page changed or the action was cancelled, read the screen again and verify the target. If the controls remain unreadable, complete the step manually.

If a screen read is incomplete, let the page settle or collapse sections you do not need, then read the screen again. A partial result cannot verify the target of a coordinate gesture.

For ordinary actions, the card and notification usually offer these choices:

- **Allow once**: this step only.
- **Allow this turn**: the same app and kind of action are not asked again this turn; the next turn asks again. With **Always ask**, coordinate-based long presses and swipes need individual confirmation. Their cards offer **Allow once** and **Cancel**.
- **Cancel**: drops only this action. The rest of the turn goes on, and the turn isn't stopped.

When you pick Phone control during first-time setup, you choose once after agreeing to the disclosure: **Ask me at key steps** (Always ask) or **Fully automatic** (Always skip). You can change it here anytime.

An approval card left for 30 seconds counts as **Cancel**. In every confirmation mode, you handle system settings, permission pages, passwords and verification codes by default. Under **Lift limits**, you can adjust those limits separately and allow AI to open and read DSH Go pages. You still handle taps and typing inside DSH Go. Edit the Hands off list in **App rules**. Links to both settings appear below Confirmation.

## Always allow

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneAlwaysAllowTitle -->
`Settings › Phone control › Always allow`

One switch and a list of apps, off by default. Turning it on first shows a line: “Once on, DSH can send content to these apps without asking. Sent content can’t be taken back.” It applies only after **Turn on**; turning it off takes one tap and brings ordinary confirmations back.

With it on, **Add app** adds an app by package name and **Remove** takes one off the list. Ordinary confirmations are skipped for these apps; hard rules still stop system settings pages, passwords and codes, payment fields, and apps set to **Hands off**.

On Android, a tap based on a screenshot may need separate confirmation even for an app on the Always allow list. “Allow visual taps in this scope for this task” covers only clearly identified ordinary targets in the current window or background task. Switching windows or performing a sensitive action may prompt you again.

## Confirmations and return

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneBackgroundGuideTitle -->
`Settings › Phone control › Confirmations and return`

Once phone control is on, this row is under **More settings** on the phone control page; tap it to read the guidance again. **Open system settings** opens DSH Go's system App info page.

When a step needs your decision, DSH Go shows a card. If the card is unavailable, it tries a notification or returns to the app. Allow phone-control notifications and pop-up alerts in system settings. Some phones also offer a permission to display pop-up windows while running in the background; allowing it can help the app return. Menu names vary by system version.

The command approval overlay for a local chat can grant permission once. Tap “Review in app” to see the context and decide in the original chat. This leaves the request pending. If Android blocks the return, open the reminder notification. An unanswered overlay counts as a rejection after 30 seconds. Switching to another host dismisses a pending local card. The request remains in its original chat. Automatic approval never carries across hosts.

If the app doesn't return after a task finishes, tap **Task complete · View result** in the notification. If the system blocks notifications or background windows, open DSH Go yourself to see the result. Turning on **Back to DSH Go when done** doesn't guarantee that the system will allow it.

## App rules

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneAppRulesTitle -->
`Settings › Phone control › App rules`

Set each app to **Hands off**, **Every step** or **As usual**. Payment, banking and brokerage apps are **Hands off** by default, and WeChat is **Every step**. Unlisted apps work as usual, and sensitive actions still need approval. Loosening a rule explains the risk first; tap **Change anyway** to apply it. Tap **Add app** to add one by package name.

You can also tap **Choose a messaging app** and select QQ, Telegram or another shortcut. Review the package name and the preset **Every step** rule, then tap **Add**. These shortcuts do not scan installed apps or change existing rules automatically.

## Lift limits

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneUnlockTitle -->
`Settings › Phone control › Lift limits` · [Open](dshgo://open/phone-unlocks)

All three are off by default, and each turns on separately:

- **System settings**: permissions, installers, security center, notifications.
- **Passwords and codes**: fill in passwords, verification and payment codes. The action log shows •••• and never what was typed.
- **DSH Go itself** lets AI open DSH Go pages and read the conversations and settings on screen. Even with this option on, AI cannot tap, scroll or type inside DSH Go. To show the next section, scroll manually and ask AI to read the screen again.

Turning one on opens a page first: what AI can then do, what could go wrong, and the disclaimer below. Press and hold **I understand the risks, turn on** for about 1.5 seconds to apply it. Turning one off takes a single tap. Nothing can be turned on while a task is running. While any is on, the Phone control page shows **Limits lifted**, the floating bar puts a small lock before its line, and **Limits lifted** in its card brings you back here. Banking and payment apps aren't here; change them in **App rules**.

Disclaimer:

- Once on, AI can do the above without anyone confirming.
- AI can be misled by content in web pages, messages or files.
- Any resulting loss to your accounts, money, data or device is yours to bear. DSH Go and its developers accept no liability.
- Turn it on only when you need it, and off when you're done.
- We advise against turning it on for a device that holds payment or banking details.

## Learning from completed tasks (Android)

When a phone task ends normally and the phone has accepted at least three actions, DSH can ask the same model and provider to draft a reusable procedure. Learning is on by default. If you take over, decline a confirmation, stop the task, or complete it by following an existing skill, DSH skips the new draft.

A completed action may not be usable for learning. If **To review** is empty and learning is on, **Phone skills** shows the most recent reason for skipping a draft found in the local engine log. The goal or steps may have been unclear, an existing skill may have handled the task, or the model may have returned no usable draft. The record can belong to an earlier task on this device.

The drafting model receives your original goal, the final DSH answer, a summary of phone actions, and short descriptions of existing skills. The action summary omits screen text, images and coordinates, and replaces typed input with a placeholder. The model is asked to turn names, numbers, amounts, addresses and message text into parameters. Before saving the draft, DSH checks for secret fields and masks quoted values, groups of digits and amounts.

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneSkillsTitle -->
A draft appears in the chat the task ran in (a card above the composer) and under **To review** in `Settings › Phone control › Phone skills`; tap **Accept**, **Edit** or **Discard**. Up to 20 drafts survive a restart and expire after 30 days. **Edit** lets you change its five sections before accepting. An update shows the added and removed lines. If the saved skill has changed since the proposal, review the newer version. Accepting a skill starts its trial. To choose an enabled skill explicitly in chat, enter its name, such as `/phone-find-item`.

A trial skill becomes active after its procedure is used successfully in one of its apps. Three misses in the latest five scored uses suspend it. Stopping it yourself, declining a confirmation, or taking over and letting it continue does not count as a miss. The five most recent results can also include unscored uses, such as network, model or quota failures. These do not contribute to suspension. Re-enabling a suspended skill starts a fresh scoring window. Switching off learning stops automatic drafts from phone tasks.

Successful learned skills can also compile a parameterized **Replay script**: open **Replay script** in the skill's details to inspect the steps in plain words, rename parameters, and replay similar tasks locally.

## Import phone skills (Android)

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneSkillsTitle -->
Go to `Settings › Phone control › Phone skills`, tap **Import a phone skill**, and choose a single UTF-8 `.md` file, such as `SKILL.md`. Use the phone skill format: a lowercase English name starting with `phone-`, a display name, a description, when to use the skill, app package names, and five sections: Entry, Steps, Pitfalls, Success criteria, and When to hand off. The Chinese section headings are also supported, as are `whenToUse` in the header and `前提` and `流程` in the body.

Check the applicable apps and the redacted procedure before confirming. The skill then appears in **My skills** as a trial. Import never overwrites an existing skill or draft with the same name, starts a task, installs a replay script, or changes phone control confirmations. Automatic learning can stay off.

## Action log and more settings

Expand **More settings** and tap **All actions** under **Recent actions**. The log stays in memory until the app process ends and excludes screen contents. If the log is unavailable, try again. A failed read cannot tell you whether an action ran.

**Non-disruptive mode** is directly available on the main page. **More settings** holds the floating bar, accessibility restoration, background running, **Fast phone control**, **Check phone control**, **Close pop-ups automatically**, text recognition, Android Shell and recent actions.

If blue boxes and numbers obscure part of the main screen, open **More settings** and turn off **Show element numbers on screenshots**. The text list keeps the element numbers and privacy masking stays in place.

- **Fast phone control**: pick a fast model dedicated to step-by-step phone actions (minimal thinking) while your main model plans the goal; leave it **Off** if your main model is already fast enough. If you change the address, protocol or request headers of a custom provider, re-enter the API key on this device and save to use the new settings for fast phone control. If a request fails, use the HTTP status code to check the provider and headers.
- **Close pop-ups automatically**: dismisses remembered pop-ups like "Skip", "Later" or "Got it" while waiting on a page without asking the model.
- **Check phone control**: shows check status and start/cancel/cleanup controls; detailed coverage, per-item results, refresh and report export live under **Technical details**. This is a partial check: untested items never count as passed, and opening the page doesn't start a check.
  - If the first status read fails, **Retry** only refreshes the status. If the check needs the foreground, return to this page and tap **Start check**. If screen-off events are unavailable, the check stays idle. Reopen the app and try again.

If the input test window is not ready, choose Input receiver check (B) in **Technical details** and tap **Start check**. When available, **Technical details** shows the failure stage, exception category and elapsed time. When the check identifies a failed tap or a missing receipt, the summary explains which stage failed. If there was no receipt, check the result of the action before tapping again. If the summary also says cleanup was not confirmed, reconnect the channel in **Non-disruptive mode** before checking again. Tap **Save sanitized report** to see touch details in the `input_probe` row and cleanup results in the `cleanup` row.

**Text recognition** shows a switch and a short data notice. Recognition is on-device, results may go to your configured model, and the SDK collects usage statistics. **Privacy details** contains the full Google SDK disclosure, what turning it off does, and the separate shared-SDK use by Remote pairing. Turning it off does not uninstall the SDK or promise to erase or stop sending accumulated statistics.

**Non-disruptive mode**:

“Background channel connected” means the connection is ready. It does not tell you which screen a task is using. A task must explicitly request the background display to use it. Ordinary requests to open an app or read the screen may still use the main display. If the background display status is unavailable, **Retry** only refreshes the status.

Turn on **Live background preview** in **Non-disruptive mode**. On the Phone control page, tap the matching task number to preview its background display without switching tasks. The preview reports a nearly black frame, an oversized frame, or a capture failure separately. A black frame alone does not indicate a protected screen.

To watch for longer, turn on **Keep screen on during a task** under **Settings** → **Performance**. The in-app preview keeps the screen awake only while showing an image. Closing the preview, encountering protected content or switching apps restores the system timeout.

Pinch to zoom if the text looks small. You can also turn on **HD preview** under **Live background preview**. This raises the in-app portrait limit from 360 × 800 to 540 × 1200. Landscape swaps the dimensions. HD may use more battery. Oversized frames fall back to standard quality. Both settings show up to 5 frames per second and leave the background display resolution unchanged.

A list or search page may expose few readable controls on the background display, even when you can see it in the local preview. The preview cannot substitute for a tool screenshot. A protected screen clears the preview. Sensitive inputs or an incomplete control tree can also prevent a screenshot from being shared. Check the page on your phone and finish the step manually. If the target app leaves the background display, check which steps completed before submitting anything again.

A background screen can keep a slot after the task ends. On the Phone control page, find **Background screen kept after the task**, check its number, tap **Close** and confirm. Save any work first. Closing the screen does not force-stop the app, which may restore the same page when reopened.

The background display can still be **Not ready** after authorization in Shizuku or Sui, or after Root or Direct ADB connects. Check the reason at the top, then tap **Check this channel again**. Raising the task limit won’t start a background display while available capacity is zero.

If a landscape app looks cropped, open **More settings** on this page, then **Background viewport**. Choose **Landscape** (1600 × 720) or **Portrait** (720 × 1600). This applies to the next new background display. It leaves the current display unchanged and cannot force an app to rotate.

Choose **Landscape with main screen proportions** to keep the longer side horizontal even when holding the phone upright. For a 1200 × 2608 screen, the background display will be about 2347 × 1080. Sizes marked “≈” are estimates based on the current display. The actual size is set when the new display opens.

If the bottom navigation is missing or the layout looks wrong, try **Match main screen**. It samples the main screen’s size, orientation and density when creating the display. Size and density scale down together if the short side exceeds 1080 pixels. The long side is capped at three times the short side. Hand off the current display and open a new one to apply changes. Apps can still choose their own layouts. Older clients may lack this option. If an older privileged service cannot open this viewport, update and reconnect or choose **Portrait**.

If an app launch is unconfirmed, read the background display again. Review any prompt to switch apps yourself.

Requires Android 14 or later. Only Shizuku and Direct ADB appear initially; Root / Sui are under **More connections (Root / Sui)**. Open one connection to see only the next setup step. Opening the page or expanding an option never authorizes or switches a connection. Direct ADB instructions and manual pairing are under **Pairing help / manual entry**; after pairing, **Cannot connect?** offers manual connection-port entry. Once enabled, only the current connection is shown; expand **Change connection** to switch. Root still requires the risk notice and root-manager authorization; su never runs before that. Connection errors remain visible when options are collapsed.

Keep the screen on and unlocked; Shizuku and Direct ADB also need Wi-Fi and wireless debugging. This page’s **More settings** holds connection keeping, background capacity, screen orientation and requirements. “Keep … channel” is off by default: without it, re-enable the mode after restarting the app or phone. Only turning it on allows DSH Go to try restoring this connection after disconnection, reopening the app or restarting the phone. Root requests authorization again; Shizuku / Sui use existing permission and wait for their service; Direct ADB uses existing pairing. After a system force-stop, open DSH Go yourself. Folding options changes none of these permissions or keeping settings.
- **Background running**: prevents Android from turning off accessibility; opens the phone settings guide.
- **Confirmations and return**: see confirmations and task results in time; see Confirmations and return above.
