# Pets and Workshop

Pick a status pet to keep you company in chats: when a turn finishes, fails or waits for your approval or answer, it pops up a bubble, and it can also float outside the app. For the Live2D Companion room, Porch visits and 3D Whale Island, see [Companion room, Porch and Whale Island](19-companion.md).

## Choose a pet

<!-- nav: commonSettings,botsPets -->
`Settings › Pets` · [Open](dshgo://open/pets)

Tap **Pets** in the Appearance group of Settings, or hold the pet in a chat and choose **Pet settings**. Pick a pet first to reveal the rest:

- Choose **Deepy**, **Whale girl**, **Pink fish** or **None**.
- **Size**: **Small**, **Standard** (default), **Large** or **Custom** (50–300% slider, saved on release).
- **Quiet mode**: animations only, no bubbles.
- **Let the host choose the pet** is off by default. Turn it on to use an installed pet named by `pet.id` in the current host’s `ui.json`, for example `{"pet":{"id":"pink-fish"}}`. If the ID is missing, unavailable or you turn this off, your original pet returns. Choosing a pet yourself turns this off. Position, size and animation settings stay local.
- Select a pet and tap the play button at the top right to open **Preview animations**. Tap an action to play it once. The preview returns to idle without changing the pet in chats or in the floating window.
- **Make a pet with AI**: turns GIFs, stickers or a theme into an importable pixel pet pack.

If you have a pet pack, tap **Import** in the pet list and select a ZIP with `pack.json` and the animation sheets. For a GIF or sticker, use **Make a pet with AI** to create a pack first.

Pet choice, size and Quiet mode apply both inside and outside the app. On Android, the floating pet outside the app scales down if its animations need more space than the screen allows.

## In chats

- The pet sits above the composer; drag left or right to move it.
- Tap a bubble to open its chat or swipe up to dismiss it. Bubbles hide while you scroll and return when you stop if the alert is still active.
- Hold the pet for **Change pet**, **Hide for 1 hour** and **Pet settings**. While hidden, **Show now** appears on the pet page.
- In a DSH chat with plugin panels, hold the pet and tap **Plugins** to open them. This also works when the plugin capsule above the composer is hidden.

## Show outside the app (Android)

1. Turn on **Show outside the app** (off by default) and grant "Display over other apps" (not needed again if phone control's accessibility service is on; otherwise the switch turns off and shows **Not allowed**). On Android 13+, if the switch stays blocked, tap **Switch disabled** for brand steps to **Allow restricted settings**.
2. Under **When to show**, pick **When active** (default: replying, showing a bubble or active in the last 5 minutes) or **Always**. Hides automatically while the app is in the foreground or during phone control tasks.
   Drag **Floating pet opacity** to preview and set the pet or companion’s opacity from 5% to 100%. The default is 100%. With **Fade when idle** on, the pet fades to 60% of your chosen opacity after 10 idle seconds. If the pet is still visible when the screen wakes, the 10 seconds start over. Bubbles and menus stay unchanged.

   Turn on **Loop the idle animation** to keep your pixel pet moving. Turn off **Fade when idle** to keep its usual opacity. Looping may use more battery and is off by default. Sleep and reduced motion still apply.

   **Tuck away when idle** is on by default. Your pet or companion slides to the edge after 30 seconds of inactivity. Even with this off, you can flick it to the edge. A tap or a new bubble brings it back. **Fade when idle** is independent.

   When a pixel pet tucks against the edge, half its body stays in view. The window narrows to free up horizontal space reserved for other poses. The pet uses the pack’s docked pose if available. Pack creators can add a `docked` animation list to `states` in `pack.json`. Set `dockedLeft` and `dockedRight` to give each side its own pose. Pets without these animations still lean against the edge.
3. Controls: tap once to play, double-tap to open the chat that needs you most, drag to snap to an edge; drag to × or hold and choose **Hide for today**, then tap **Restore** on the pet page when needed.
4. Show the room companion instead: under **Show in the floating window**, pick **Room companion** (**Pixel pet** by default; requires a character in the Companion room, with **Framing** set to **Full body** or **Half body**). Tapping her head, face or body triggers different reactions; uses more battery than the pixel pet, pauses when hidden or screen-off. If rendering fails on Android, the floating window retries once at a lower resolution before falling back to the pixel pet.

   If the companion disappears and stays invisible, the app tries to reload her once. Loading pauses while the screen is off or the window is hidden. If **Retry** appears under **Show in the floating window**, tap it to reload without switching characters.

With **Stay with me** on, tap once to talk to her. Double-tap the pixel pet to open the work chat or double-tap the room companion to enter her room.

If your phone blocks opening the app after a double-tap or screenshot, tap the **Open from pet** notification to continue. If no notification appears, allow background pop-ups for DSH Go or enable this notification channel in system settings.

## Progress notifications on Android and HarmonyOS

On Android, turn on **Show live activity** on the pet page to see work in progress in notifications. This setting is independent of the floating window. If notifications or the channel are blocked, follow the link on this page to check notification settings.

On HarmonyOS, working and waiting notifications can include your pet’s picture. The system controls how the notification appears.

## Pet picture in picture on iPhone

Under [Phone control settings](dshgo://open/phone), pet picture in picture is optional and off by default. When enabled, iOS shows the pixel pet in a standard PiP window (no Companion Live2D WebView) and may still suspend background tasks. Android's overlay window, action wheel and screenshot question do not apply on iPhone.

## Action wheel, screenshot questions and quick ask (Android)

- Action wheel: hold the floating pet to fan out round buttons, slide to an action and release to run (slide back or outside to cancel; release in place to keep open and tap). A scrollable list appears on small screens, with larger fonts or when there are too many actions for the wheel.
- With **Stay with me** on, hold the floating pet and choose **Work mode** to use **Ask**, **New chat** and app shortcuts. Choose **Room mode** to talk to her again. Both menus keep the same appearance and screen watching settings. You can pause screen watching from either menu. Turning **Stay with me** off and back on resets the menu to room mode.
- Under **Show outside the app**, enable **Tap the floating pet to ask** to open Quick ask with one tap on a pixel pet. This is off by default. Double-tapping still opens the chat.
- Open **App shortcuts**, select up to two apps in the order you want and tap **Save**. Hold the floating pet and tap an app icon to launch it. Deselect and reselect apps to change their order. Uninstalled apps disappear from the menu.
- **Screenshot & ask DSH-Go**: hides the pet and wheel, captures the screen and drops the image into a new-chat draft (never sends automatically or overwrites existing drafts; stored only in private temp cache, not the gallery). Requires Android 11+ and phone control accessibility; protected screens are not bypassed.
  - In pet settings, turn on **Add screenshots to current chat** to append screenshots to the open DSH chat without replacing text or attachments. With no chat open, the image goes into a new-chat draft.
- Quick ask and bubble decisions: hold the pet and pick Quick ask for a floating input bar (can switch to a new chat; reopen if the host changes). Its mic uses the offline speech model only. Ordinary tool approvals and simple single-choice questions can be answered in the bubble; complex or expired requests open the app.
- With an external agent selected, Quick ask shows the engine and target chat. You can also choose a new chat. Read replies and handle approvals in the app. Screenshot & ask places the image in a new draft for that engine and waits for you to send it.
- When a task started from Quick ask ends, scroll inside the bubble to read a preview of the reply. Swipe left on the preview to dismiss it. Tap **Open chat** in the heading for the full reply or **Ask** to follow up. Combined alerts omit reply text. If the pet receives no confirmation, your draft stays in the input bar. Tap the notice to open the draft in a new chat, where you can review and send it.

## Workshop

The Workshop hosts community-made theme packs, pixel pets and companions. Open it from "Theme Workshop" in theme settings, or **Workshop** in pet settings or the Companion room. If all three entries are missing, check whether your build includes the Workshop. Builds with an empty `DSH_WORKSHOP_ORIGIN` hide these entries. You can still import local files.

- **Browse**: explore a two-column visual card grid; search by name, author, description, tags or category; filter by **Themes**, **Pixel pets** or **Companions**, then refine with **Sort** (**Default**, **Trending**, **Most installed**, **Most liked**, **Newest**), per-kind **Category** chips and popular tags (tap **Reset filters** if nothing matches). Cards show install and like counts; item details show cover, description, author (with a Whale Island number badge if claimed), license, size and clickable tags. Without signing in, tap **Like** or pick up to 2 tags under **Community impressions** (**Great look**, **Polished**, **Fun**, **Well adapted**, **Reliable**, **Useful**). Theme packs offer **Preview theme** (**Chat**/**New chat** in **Light**/**Dark**, or **Try across the app** without saving settings or leaving temporary files; closing or tapping **Exit preview** restores automatically, or tap **Install now**). Tap **Get** to install (asks before overwriting local items); browsing, liking, previewing and installing need no sign-in.
- **Installed**: manage items installed from the Workshop, update or uninstall, and see withdrawn notices; works offline. Tap **Share my setup** to pack installed Workshop creations (and optional plugins) into a link, QR code or file; recipients can install the Workshop items even with no host connected.
- **My uploads**: requires GitHub sign-in; shows **Creator stats** (**Approved works**, **Total installs**, **Total likes**), unlocks the **Workshop Creator** keepsake badge on your first approved work, triggers Companion room milestone greetings, and lets you **Withdraw** any submission.
  - The Workshop server keeps withdrawn submissions for auditing. You can’t delete these records. Turn on **Hide withdrawn submissions on this device** in the full list. To see them again, turn it off or filter by **Withdrawn**.

Submitting and account notes:

- Uploading: tap **Submit** in **Browse** or **My uploads** to pick a local theme pack, imported pet or active companion, or tap **Choose a file** for a ZIP directly. Only one name is required (blank optional fields auto-fill); pick a **Category** and **Suggested tags** (local theme packs pre-fill description and tags), review the cover and bundle, tick **I confirm I have the right to share this**, and submit — items passing format checks list right away. If a broken local draft record won't clear, **Let go of this record** clears only the local record without cancelling what the Workshop already received.
- GitHub sign-in and reports: submitting, viewing uploads and **Report** require **Sign in with GitHub** (reads only public username and ID, never touches repositories; sign out in **My uploads** or revoke under GitHub Applications). First use asks to **Agree and continue** sending your GitHub credential to the Workshop for identity verification; browsing and installing work without agreeing. Reports are reviewed manually and never trigger automatic takedowns.
