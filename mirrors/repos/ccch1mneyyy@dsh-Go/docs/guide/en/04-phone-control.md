# Phone control

Let DSH read the screen, tap and type to get things done on your phone. Pause or stop it anytime. Phone control works only with this phone's engine and isn't loaded in Safe mode.

## iPhone / iOS

<!-- nav: commonSettings,hubSettingsPhoneControl -->
`Settings › Phone control` · [Open](dshgo://open/phone)

iPhone uses its local developer connection (CoreDevice by default) — it does not use Android accessibility, Shizuku, ADB or Android's background display.

Setup:

1. Enable Developer Mode and keep the iPhone unlocked; confirm the local developer VPN (called LocalDevVPN here) shows **Connected**.
2. Import a Remote Pairing file under local connection settings (migrate an older file if present, then choose whether to keep it on this phone or use it once). Without one, generate it over USB with a computer first — a normal USB trust record or Apple ID cannot replace it; see the [pairing guide](https://github.com/ccch1mneyyy/dsh-Go/blob/main/tooling/ios/phone-control/PAIRING-WINDOWS.md).
3. Turn on the developer connection and run a check (saving credentials does not prove a connection). If **Working…** hangs, tap **Cancel** and check LocalDevVPN before trying again; prepare a developer image only when one is actually missing.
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
4. Tap **Read current screen** to see what DSH can read. This reading isn't sent to the model.

During a task, text on the screen is sent to the model you chose; with a vision model, a screenshot may be included. Bank card and ID numbers are masked first.

## Restore accessibility automatically

<!-- nav: commonSettings,hubSettingsPhoneControl,a11yRestoreTitle -->
`Settings › Phone control › Restore accessibility automatically`

Expand **More settings** and open this row, read the explanation and tap **Authorize and enable**. A connected Shizuku, Sui, root or self-ADB channel can grant permission (the page says which one it will use). If neither is available, follow the setup page or copy the displayed command and run it once on your computer. Restoration requires both the in-app phone-control switch and the system permission.

When authorizing through Shizuku (including Sui) or self-ADB, the app checks whether the permission was actually granted. It distinguishes an authorization request that could not be completed through the channel, an explicit system denial, and an acknowledged request that still left the permission ungranted. An explicit denial is not reported as an ADB disconnection. A temporary Shizuku or self-ADB authorization connection may close normally afterward; that alone does not mean the attempt failed. If the system denies permission, using the computer command is not guaranteed to succeed.

After granting permission, turning off the accessibility service in Android settings will trigger an attempt to turn it back on. To stop phone control, turn off the switch inside DSH Go. Restoration changes only DSH Go's service entry and preserves other accessibility services.

After a system force-stop, reopen DSH Go before it can recover. Repeated failures back off to about ten minutes between attempts. This permission does not keep the app alive indefinitely or fix the underlying cause of a service crash.

## Android Shell (separate authorization)

<!-- nav: commonSettings,hubSettingsPhoneControl,androidShellTitle -->
`Settings › Phone control › Android Shell`. Off by default: enable Phone control, then separately accept the Shell risk notice. Commands run in Android `sh` on this phone, not Ubuntu bash. Accessibility, the background display, and Android 14 are not required.

- Shizuku: install and start Shizuku yourself, explicitly request authorization here, then connect. The actual service identity may be shell (UID 2000) or root (UID 0); check the status and each command confirmation.
- **Self-ADB**: enable Wireless debugging in Android Developer options, open its pairing-code dialog, and enter the six-digit code and pairing port here (or use discovery). Connect after pairing. The connection port differs from the pairing port; leave it blank to discover a local endpoint. Pairing codes are not saved or logged. This feature does not contact other devices.

Every `android_shell` tool call requires native confirmation of the complete command and actual identity, with the same **Allow once** / **Allow this turn** / **Cancel**: Allow once passes only this command; after Allow this turn the rest of this turn's commands don't ask; Cancel drops only this command. Screen-control exemptions and **Always allow** don't apply, and the next turn asks for each command again. System authorization, background-display authorization, and accessibility-restoration authorization do not authorize arbitrary commands. App rules cannot constrain every Shell operation. Do not rewrite a cancelled command or switch channels to bypass the decision.

The default command deadline is 30 seconds, with a 60-second maximum. Commands are limited to 2048 UTF-8 bytes, with a shared 64 KiB text-output cap and explicit truncation. Results include the actual exit code, stdout, stderr and timeout/cancellation status. Output goes to the current model: do not run commands that print secrets, login state or other content you do not want sent. Interactive terminals, binary transfer and persistent background jobs are not supported. Ubuntu paths, working directories and environment are not inherited.

**Stop Android Shell** cancels commands. Turning off Phone control, ending the task, turning off the screen or stopping the engine also invalidates execution. Cancellation attempts to terminate the owned process group; it cannot undo changes or requests already sent to Android services, nor guarantee cleanup of scripts that deliberately detach from the group. After timeout, disconnection or an unknown result, inspect the outcome rather than automatically retrying or replaying through another backend. This is not a sandbox: shell is not root and cannot arbitrarily read other apps’ private data.

## Ask DSH to do something

Go back to a chat and say what you want done. While a task runs:

- Keep the screen on and unlocked. Turning the screen off stops the task.
- Passwords, verification codes, payments and system settings are up to you (unless you turn them on under Lift limits below). When a step needs you, **Your turn** appears; tap **Continue** when you're done. When one of these rules is the reason, the card's title says so, like **Passwords and codes are yours to enter** or **System settings are yours to change**.
- A task ends on its own when DSH makes no new move for 3 minutes.

Alarms, events, maps and sharing don't need the accessibility service.

## Floating bar

When a task starts, a floating bar appears at the top center and a light band runs around the screen edge. The bar has three shapes, switches only when tapped by default, and closes when the turn ends:

- Capsule: shows the active app icon on the left, the current step and elapsed time in the center, and **Pause** (becomes **Continue** when paused; hold 1 second to stop) plus **Back to DSH Go** on the right. Drag to reposition, or drag off a side edge to shrink into a ball.
- Card: tap the capsule text to expand DSH's thoughts and recent steps, type a steer, or tap **Shrink to a ball** / **Stop**; tap the text again to fold.
- Ball: tap the app icon on the capsule or **Shrink to a ball** in the card; fades and tucks half off-edge after 3 seconds idle. Tap to open, or hold 1 second to stop.
- System island: on HyperOS, ColorOS and MagicOS with notifications, **Live activity** and the phone's island permission enabled, progress shows in the system island instead (**Pause** and **Stop phone control** inside); turn off **Show in the system island** if you prefer the steps card.
- Background preview window: in Non-disruptive mode with **Live background preview** on, a small view-only side window replaces the bar (no edge glow); tap to toggle size, drag sides, or minimize to a ball (hold 1 second to stop).

When approval is needed, the capsule says "Waiting for you below" and the confirmation card appears at the bottom.

Expand **More settings** on the phone control page, then adjust it under **Floating bar** (shown once phone control is on):

- **Idle opacity**: how far the ball fades after 3 seconds untouched, 30% to 100%, 70% by default. A touch brings it back; the capsule, the card and anything waiting for you stay solid.
- **Screen edge glow**: on by default. Turned off, no light runs round the screen while DSH works.
- **Collapse when idle**: off by default, so the bar folds only when you tap it. Turned on, the card closes after a few untouched seconds and the capsule then shrinks to a ball, opening by itself when you need to approve something.
- **Show in the system island**: on by default, and only available on phones with an island of their own. On, progress shows in the system's island instead of the floating bar; it needs notifications allowed, **Live activity** on and the phone's island permission; without them the floating bar shows as usual.
- **Back to DSH Go when done**: on by default. When the reply ends and the app is in the background, it tries to bring you back to that chat. If the system blocks background windows, use the notification; see Confirmations and return below.

Whatever the settings, the bar closes when the reply ends.

## Stop

- Hold the pause key on the floating bar for a second, or hold the ball for a second; the open card also has **Stop**.
- **Stop** on the "Operating your phone" card on the phone control page.
- **Stop phone control** on the engine notification. **Stop engine** on the same notification stops the whole engine.

A stop affects this turn only: the rest of this turn's phone actions don't run, and the next turn resumes and asks you again — no need to turn phone control back on in Settings. **Cancel** on a confirmation card is different: it drops just that one action, leaves the rest of the turn alone, and doesn't stop the turn.

## Confirmation

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneConfirmTitle -->
`Settings › Phone control › Confirmation` · [Open](dshgo://open/phone-confirm)

- **Always ask** (default): asks before entering a new app or performing real outgoing sends, deletions or payments (ordinary search submissions don't prompt repeatedly).
- **This task**: asks once this turn. Choose **Allow this turn** on the card to let the rest of the turn proceed; task approval expires after 30 idle minutes.
- **Always skip**: acts without asking. Asks you to confirm before turning on.

The card and the notification always have the same three answers:

- **Allow once**: this step only.
- **Allow this turn**: the same app and kind of action are not asked again this turn; the next turn asks again.
- **Cancel**: drops only this action. The rest of the turn goes on, and the turn isn't stopped.

When you pick Phone control during first-time setup, you choose once after agreeing to the disclosure: **Ask me at key steps** (Always ask) or **Fully automatic** (Always skip). You can change it here anytime.

An approval card left for 30 seconds counts as **Cancel**. In every mode, system settings and permission pages, passwords and verification codes, and DSH Go itself stay with you unless turned on under **Lift limits**; apps set to Hands off are changed in **App rules**. Confirmation lists these, with links to both.

## Always allow

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneAlwaysAllowTitle -->
`Settings › Phone control › Always allow`

One switch and a list of apps, off by default. Turning it on first shows a line: “Once on, DSH can send content to these apps without asking. Sent content can’t be taken back.” It applies only after **Turn on**; turning it off takes one tap and brings ordinary confirmations back.

With it on, **Add app** adds an app by package name and **Remove** takes one off the list. Ordinary confirmations are skipped for these apps; hard rules still stop system settings pages, passwords and codes, payment fields, and apps set to **Hands off**.

## Confirmations and return

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneBackgroundGuideTitle -->
`Settings › Phone control › Confirmations and return`

Once phone control is on, this row is under **More settings** on the phone control page; tap it to read the guidance again. **Open system settings** opens DSH Go's system App info page.

When a step needs your decision, DSH Go shows a card. If the card is unavailable, it tries a notification or returns to the app. Allow phone-control notifications and pop-up alerts in system settings. Some phones also offer a permission to display pop-up windows while running in the background; allowing it can help the app return. Menu names vary by system version.

If the app doesn't return after a task finishes, tap **Task complete · View result** in the notification. If the system blocks notifications or background windows, open DSH Go yourself to see the result. Turning on **Back to DSH Go when done** doesn't guarantee that the system will allow it.

## App rules

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneAppRulesTitle -->
`Settings › Phone control › App rules`

Set each app to **Hands off**, **Every step** or **As usual**. Payment, banking and brokerage apps are **Hands off** by default, and WeChat is **Every step**. Unlisted apps work as usual, and sensitive actions still need approval. Loosening a rule explains the risk first; tap **Change anyway** to apply it. Tap **Add app** to add one by package name.

## Lift limits

<!-- nav: commonSettings,hubSettingsPhoneControl,phoneUnlockTitle -->
`Settings › Phone control › Lift limits` · [Open](dshgo://open/phone-unlocks)

All three are off by default, and each turns on separately:

- **System settings**: permissions, installers, security center, notifications.
- **Passwords and codes**: fill in passwords, verification and payment codes. The action log shows •••• and never what was typed.
- **DSH Go itself**: tap and type inside DSH Go.

Turning one on opens a page first: what AI can then do, what could go wrong, and the disclaimer below. Press and hold **I understand the risks, turn on** for about 1.5 seconds to apply it. Turning one off takes a single tap. Nothing can be turned on while a task is running. While any is on, the Phone control page shows **Limits lifted**, the floating bar puts a small lock before its line, and **Limits lifted** in its card brings you back here. Banking and payment apps aren't here; change them in **App rules**.

Disclaimer:

- Once on, AI can do the above without anyone confirming.
- AI can be misled by content in web pages, messages or files.
- Any resulting loss to your accounts, money, data or device is yours to bear. DSH Go and its developers accept no liability.
- Turn it on only when you need it, and off when you're done.
- We advise against turning it on for a device that holds payment or banking details.

## Learning from completed tasks (Android)

When a phone task ends normally and the phone has accepted at least three actions, DSH can ask the same model and provider to draft a reusable procedure. Learning is on by default. If you take over, decline a confirmation, stop the task, or complete it by following an existing skill, DSH skips the new draft.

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

Expand **More settings**. **Recent actions** logs every step, without screen contents. Tap **All actions** to see them. The log lasts until the app closes.

**Non-disruptive mode** is directly available on the main page. **More settings** holds the floating bar, accessibility restoration, background running, **Fast phone control**, **Check phone control**, **Close pop-ups automatically**, text recognition, Android Shell and recent actions.

- **Fast phone control**: pick a fast model dedicated to step-by-step phone actions (minimal thinking) while your main model plans the goal; leave it **Off** if your main model is already fast enough.
- **Close pop-ups automatically**: dismisses remembered pop-ups like "Skip", "Later" or "Got it" while waiting on a page without asking the model.
- **Check phone control**: shows check status and start/cancel/cleanup controls; detailed coverage, per-item results, refresh and report export live under **Technical details**. This is a partial check: untested items never count as passed, and opening the page doesn't start a check.

**Text recognition** shows a switch and a short data notice. Recognition is on-device, results may go to your configured model, and the SDK collects usage statistics. **Privacy details** contains the full Google SDK disclosure, what turning it off does, and the separate shared-SDK use by Remote pairing. Turning it off does not uninstall the SDK or promise to erase or stop sending accumulated statistics.

**Non-disruptive mode**:

Requires Android 14 or later. Only Shizuku and Direct ADB appear initially; Root / Sui are under **More connections (Root / Sui)**. Open one connection to see only the next setup step. Opening the page or expanding an option never authorizes or switches a connection. Direct ADB instructions and manual pairing are under **Pairing help / manual entry**; after pairing, **Cannot connect?** offers manual connection-port entry. Once enabled, only the current connection is shown; expand **Change connection** to switch. Root still requires the risk notice and root-manager authorization; su never runs before that. Connection errors remain visible when options are collapsed.

Keep the screen on and unlocked; Shizuku and Direct ADB also need Wi-Fi and wireless debugging. This page’s **More settings** holds connection keeping, background capacity, screen orientation and requirements. “Keep … channel” is off by default: without it, re-enable the mode after restarting the app or phone. Only turning it on allows DSH Go to try restoring this connection after disconnection, reopening the app or restarting the phone. Root requests authorization again; Shizuku / Sui use existing permission and wait for their service; Direct ADB uses existing pairing. After a system force-stop, open DSH Go yourself. Folding options changes none of these permissions or keeping settings.
- **Background running**: prevents Android from turning off accessibility; opens the phone settings guide.
- **Confirmations and return**: see confirmations and task results in time; see Confirmations and return above.
