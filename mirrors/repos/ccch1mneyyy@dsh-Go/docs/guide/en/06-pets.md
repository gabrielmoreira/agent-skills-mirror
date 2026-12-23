# Pets and Workshop

Pick a status pet to keep you company in chats: when a turn finishes, fails or waits for your approval or answer, it pops up a bubble, and it can also float outside the app. For the Live2D Companion room, Porch visits and 3D Whale Island, see [Companion room, Porch and Whale Island](19-companion.md).

## Choose a pet

<!-- nav: commonSettings,botsPets -->
`Settings › Pets` · [Open](dshgo://open/pets)

Tap **Pets** in the Appearance group of Settings, or hold the pet in a chat and choose **Pet settings**. Pick a pet first to reveal the rest:

- Choose **Deepy**, **Whale girl**, **Pink fish** or **None**.
- **Size**: **Small**, **Standard** (default), **Large** or **Custom** (50–300% slider, saved on release).
- **Quiet mode**: animations only, no bubbles.
- **Make a pet with AI**: turns GIFs, stickers or a theme into an importable pixel pet pack.

Pet choice, size and Quiet mode apply both inside and outside the app.

## In chats

- The pet sits above the composer; drag left or right to move it.
- Tap a bubble to jump to its chat; swipe up to dismiss it.
- Hold the pet for **Change pet**, **Hide for 1 hour** and **Pet settings**. While hidden, **Show now** appears on the pet page.

## Show outside the app (Android)

1. Turn on **Show outside the app** (off by default) and grant "Display over other apps" (not needed again if phone control's accessibility service is on; otherwise the switch turns off and shows **Not allowed**). On Android 13+, if the switch stays blocked, tap **Switch disabled** for brand steps to **Allow restricted settings**.
2. Under **When to show**, pick **When active** (default: replying, showing a bubble or active in the last 5 minutes) or **Always**. Hides automatically while the app is in the foreground or during phone control tasks.
3. Controls: tap once to play, double-tap to open the chat that needs you most, drag to snap to an edge; drag to × or hold and choose **Hide for today**, then tap **Restore** on the pet page when needed.
4. Show the room companion instead: under **Show in the floating window**, pick **Room companion** (**Pixel pet** by default; requires a character in the Companion room, with **Framing** set to **Full body** or **Half body**). Tapping her head, face or body triggers different reactions; uses more battery than the pixel pet, pauses when hidden or screen-off, and falls back to the pixel pet if unsupported.

## Pet picture in picture on iPhone

Under [Phone control settings](dshgo://open/phone), pet picture in picture is optional and off by default. When enabled, iOS shows the pixel pet in a standard PiP window (no Companion Live2D WebView) and may still suspend background tasks. Android's overlay window, action wheel and screenshot question do not apply on iPhone.

## Action wheel, screenshot questions and quick ask (Android)

- Action wheel: hold the floating pet to fan out round buttons, slide to an action and release to run (slide back or outside to cancel; release in place to keep open and tap). Falls back to a scrollable list on small screens or large fonts.
- **Screenshot & ask DSH-Go**: hides the pet and wheel, captures the screen and drops the image into a new-chat draft (never sends automatically or overwrites existing drafts; stored only in private temp cache, not the gallery). Requires Android 11+ and phone control accessibility; protected screens are not bypassed.
- Quick ask and bubble decisions: hold the pet and pick Quick ask for a floating input bar (can switch to a new chat; reopen if the host changes). Its mic uses the offline speech model only. Ordinary tool approvals and simple single-choice questions can be answered in the bubble; complex or expired requests open the app.

## Workshop

The Workshop hosts community-made theme packs, pixel pets and companions. Open it from "Theme Workshop" in theme settings, or **Workshop** in pet settings or the Companion room.

- **Browse**: explore a two-column visual card grid; search by name, author, description, tags or category; filter by **Themes**, **Pixel pets** or **Companions**, then refine with **Sort** (**Default**, **Trending**, **Most installed**, **Most liked**, **Newest**), per-kind **Category** chips and popular tags (tap **Reset filters** if nothing matches). Cards show install and like counts; item details show cover, description, author (with a Whale Island number badge if claimed), license, size and clickable tags. Without signing in, tap **Like** or pick up to 2 tags under **Community impressions** (**Great look**, **Polished**, **Fun**, **Well adapted**, **Reliable**, **Useful**). Theme packs offer **Preview theme** (**Chat**/**New chat** in **Light**/**Dark**, or **Try across the app** without saving settings or leaving temporary files; closing or tapping **Exit preview** restores automatically, or tap **Install now**). Tap **Get** to install (asks before overwriting local items); browsing, liking, previewing and installing need no sign-in.
- **Installed**: manage items installed from the Workshop, update or uninstall, and see withdrawn notices; works offline. Tap **Share my setup** to pack installed Workshop creations (and optional plugins) into a link, QR code or file; recipients can install the Workshop items even with no host connected.
- **My uploads**: requires GitHub sign-in; shows **Creator stats** (**Approved works**, **Total installs**, **Total likes**), unlocks the **Workshop Creator** keepsake badge on your first approved work, triggers Companion room milestone greetings, and lets you **Withdraw** any submission.

Submitting and account notes:

- Uploading: tap **Submit** in **Browse** or **My uploads** to pick a local theme pack, imported pet or active companion, or tap **Choose a file** for a ZIP directly. Only one name is required (blank optional fields auto-fill); pick a **Category** and **Suggested tags** (local theme packs pre-fill description and tags), review the cover and bundle, tick **I confirm I have the right to share this**, and submit — items passing format checks list right away. If a broken local draft record won't clear, **Let go of this record** clears only the local record without cancelling what the Workshop already received.
- GitHub sign-in and reports: submitting, viewing uploads and **Report** require **Sign in with GitHub** (reads only public username and ID, never touches repositories; sign out in **My uploads** or revoke under GitHub Applications). First use asks to **Agree and continue** sending your GitHub credential to the Workshop for identity verification; browsing and installing work without agreeing. Reports are reviewed manually and never trigger automatic takedowns.
