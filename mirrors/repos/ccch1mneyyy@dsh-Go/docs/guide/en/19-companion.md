# Companion room, Porch and Whale Island

The Companion room is a dedicated full page with an animated Live2D character, separate from the status pet (see [Pets and Workshop](06-pets.md)).

## Opening the room and the five tabs

If only the background appears or the stage displays incorrectly on Android, toggle **Web display compatibility** under **Settings** → **Interface**, then leave and reopen the room. If a blank-frame notice appears, tap **Settings** on the notice to jump to that option. Save any drafts on local or SSH pages before changing it, as those pages will reload.

To hide the companion room row in the sidebar, add `"companionRow"` to the `hide` list in the current host’s `ui.json`. You can still open the room from Switch mode.

Tap **Switch mode** at the top of the chat list and choose **Companion room** (or set it as your startup mode). When bundled assets are included, she swims in on your first visit; you can also remove or restore her, import custom ZIP packs, or browse **Workshop**. Assets stay on this phone.

The bottom bar has five tabs:

- **Room**: interactive stage, chat composer and conversation log drawer.
- **Memories**: view, add, edit or delete **What she remembers**. In Full mode, the app selects relevant memories for each question and sends them with the request to hosts that support phone memory. You don’t need the old automatic recall switch. On supported devices, open Memory search to download a local model (about 24 MB). The app tries Hugging Face first and hf-mirror.com if needed, checking the same file digests for both sources. Neither download site receives your memories or questions.
  - **Organize chats automatically** is on by default for all companions on this phone. The model extracts memories from room chats and organizes them by day when idle. Pausing stops both tasks. Saved memories stay available, and you can still add, edit or delete cards and ask her to remember something. When you resume, the next run includes pending chats from the pause.
  - In **Import and export memories**, copy the text of current memories. Notification summaries and chats are excluded. Paste `{"memories":[{"text":"I enjoy walking"}]}` or an `items` array, select one item and review it before saving a new memory. Other apps do not sync automatically.
- **Errands**: manage reminders and errands you leave with her. Open a finished errand, tap **Delete** and confirm to remove its record. Chats and memories are kept.
- **Porch**: outfit card, neighbor pairing, visits and your postcard journal.
- **Her**: persona, chat mode, **Her model**, **Her voice**, **Room appearance**, **You two**, initiative pace and device integrations.

For your own Live2D model, ZIP the `.model3.json`, `.moc3`, textures and other assets with their original folder structure. The room reuses the installed runtime or installs it from the bundled assets. If your build has no bundled assets and reports a missing runtime, import a compatible full pack from a trusted source first, then import your model.

The room loads the model’s `.motion3.json` motions. In **Moves and faces**, rename motions and choose which ones the companion can use in replies. Local packs can also bind a tap to an `action` in a `character.json` zone, for example `{"id":"head","from":0,"to":0.2,"action":"nod"}`. The binding works in the room and the floating window. Workshop export removes it.

## Stage, appearance and full-log glass ball

- Stage interactions: pat her head, tap her face/body/tail, poke three times, pinch to zoom and pan, feed snacks from the shell, play with the bubble, rest on the cushion, or tilt/shake the phone (shaking requires a motion sensor and reduced motion off).
- Under **Her** → **How often she speaks up**, enable **Use model replies for touch** to ask the current model for a short reaction. This is off by default. The device can make up to 20 requests per day, which may incur charges. Preset lines remain available offline.
- **Room appearance**: open from the **Her** tab to choose the chat style (bubbles or plain) and customize light/dark mode, accent color and backdrop (ambient glow, ocean scene, curated scenes or a custom photo with blur/scrim).
- Log and adjustable glass ball: the room remembers your last view (stage, half log or full log) across visits. Tap the history button for the full log. Pull a speech bubble down for the half log, then drag the handle up for full screen.
  - Over the full log, she sits in a centered floating glass ball at the top: double-tap to return to the stage, or pull down for the half log.
  - Long-press the glass ball to pan with one finger and pinch-to-zoom with two (saved per model, with one-tap **Reset**); it drops frame rate when idle to save battery.
  - In Full mode, replies render lists, tables, images, interactive components and clickable turn files; filter by **Images & files** or **About your screen**, search, or tap **Open in chat** to open her host thread.
  - In Full mode, tap **Photos** beside the stage text box. Hold **Photos** to select an image from files or open the camera on devices that support it. You can remove photos or add a caption before sending. You can also send photos on their own. Once sent, they stay in the host chat as attachments. Starting a new chat clears unsent selections from the previous chat and leaves your original photos in the album.
  - If you use **Open in chat** to send a task, the pet can let you know when it finishes or fails after you leave the chat. The bubble respects your notification and chat mute settings and omits the title and message. Stage conversations and screen comments stay quiet.
- To delete the original words behind a saved memory in **Light** mode, ask her to forget that specific memory and delete the original messages too. If a confirmation card appears, check the excerpt and number of messages before tapping **Erase**. This is permanent. Tap **Keep** to retain the original messages.
  - On the **Memories** tab, the menu beside an entry lets you **Forget** the memory. The original chat stays, as it does with **New chat** and **Remove assets**. The log has no controls for deleting arbitrary messages or clearing the whole history. Removing local memories leaves host conversations intact.
- Home-screen widget: add the Companion room widget to see what she is doing and her latest line, and tap to enter.

## Chat mode, voice and persona

- **How she talks** and **Her model**:
  - **Light**: chat only, the phone calling **Her model** directly (no local engine needed). History stays on this phone. **New chat** starts a new section in the log and keeps earlier messages. By default it uses the DeepSeek API key saved in Settings; you can also pick a model of this phone's own providers (listed while the engine runs, if their key was entered on this phone), or **Another model**: the address, key and model name of any OpenAI- or Anthropic-compatible service, with **Try it** to check first. Unavailable if signed in with a DeepSeek account without a key.
  - **Full**: runs as a dedicated conversation on the active host's DSH (kept out of the main chat list). Supports host tools and third-party providers configured on the local engine (switch under **Her model**, or adopt an existing bound chat); on this phone's engine she can also operate the phone without toggling Phone control's main switch, while sensitive actions still require your tap confirmation. **New chat** archives the previous chat on the host. Find it again under **Bind existing chat**. Her memories stay in place. With this version of the local engine, changing the model or reasoning effort for this room chat leaves the defaults for new work chats intact, even when you remember the last selection.
  - The room tries to resume your previous conversation after a restart. If clearing memories rules out using that chat or the host cannot continue with this phone’s memories, the room starts a new chat. Use **Bind existing chat** to find archived room chats on that host.
  - To preview an old chat, open **Bind existing chat** and tap the **View chat history** icon beside a chat. Scroll up to see older messages and images. Your current chat stays active and archived chats stay archived.
  - Defaults to **Full** while a host is connected and **Light** otherwise.
- **Her voice**: open under the **Her** tab and enable **Let her speak** (mutes immediately when you type or speak). Choose **The phone's own**, **Popular services** (Xiaomi MiMo with voice cloning, OpenAI, SiliconFlow, Alibaba Model Studio and Volcengine Doubao 2.0 and 3.0), or your own OpenAI-compatible / custom HTTP endpoint, and test with **Preview**. External services receive what she says.
  - By default, the system voice reads a line if the external service fails. Turn off **Use the system voice if the service fails** to skip that line and keep the chosen voice for the next one. This setting applies only in her room, even when she uses the read-aloud voice.
- To change how your companion refers to themselves or speaks in chat, describe the preferred wording and tone in the persona under **Her**. This affects replies. Fixed labels in the app stay the same.
- Persona, bond and pace: edit her name, what she calls you and her full persona (with **Reset**) under **Her**; **You two** tracks closeness; **How often she speaks up** sets spontaneous prompts and other-chat alerts (**Now and then** by default, or **Often**, **Chatty** or **Quiet**).

## Screen watching, notices and digital assistant (Android)

Android-only capabilities:

- Under **Her**, turn on **Watch the screen with me**, grant access and choose how often she speaks. The app sends permitted screen text to the selected model for recognition. If you also allow screen images and a vision model is available, requests may include images. Recognition may incur charges.
  - The settings row shows when the app last read the screen successfully. It also tells you if screen protection, unavailable text recognition or active phone control caused the last check to be skipped. The time may stay the same if the screen is unchanged or unreadable. She can read the screen without commenting.
  - Open **Model for screen images**, choose a model and tap **Save**. The room checks whether the current host can use images on that channel. The check sends no pictures. If the host reports that the model cannot take images, the previous setting stays in place. If an older host or a temporary connection problem prevents the check, you can still save the choice. The room checks again before sending an image.
  - If small print is hard to read, choose an image model and turn on **Higher image detail**. For screen and album images sent to that model, the long edge can reach 1024 pixels. The default is up to 512 pixels. Older hosts keep the default, and lower model limits can reduce the size further. Higher detail may use more data and memory and may cost more.
  - Choose **Silent** to keep recognizing scenes at the Quiet pace. She won’t comment, add chat messages or create long-term memories from these observations. Screen watching doesn’t save screenshots or raw screen text. The daily summary on this device includes only activity categories and estimated costs. It resets on first access the next day.
  - Other modes ask the model to keep comments brief, use its own words and avoid guessing. The wording depends on the model. Turn on **Remember what you watch together** to keep screen remarks in long-term memory.
- App notices: after granting Android notification access, choose per-app alerts or recent-memory summaries (off with an empty list by default). Selected excerpts go to her configured model and count toward usage; raw text is never persisted, watching pauses on the lock screen, and recent memories fade after 7 days (deletable under **Memories**). Reply drafts always require your full review and phone-control confirmation before sending.
- **System digital assistant**: under **Her**, open **System digital assistant** → **Choose the default assistant** and pick "DSH Go Companion" so your system assistant gesture opens the room listening. Optionally enable **Include page text on wake** and **Allow calendar access** (results go to her active model; revocable anytime in Android permissions).
  - If the system blocks the assistant picker, the app tries the default apps settings. Turning off page sharing clears any page text still waiting for delivery to the room. If calendar access is missing, tap **Open Android app permissions** to review it.

## Porch: pairing, visits and postcards

Switch to the **Porch** tab so your companion can visit friends across devices.

- **Outfit card**: on first visit she offers **Draft one for her** from her name and persona alone (never touching your chats or memories). Tap any field to edit in place, tap **Try another** to redraft, and tap **Wear this out** to publish (Star holders with a claimed Whale Island automatically carry their numbered stamp).
- **Add a neighbor**: both sides need an outfit card first. Tap **Pairing code** to show or copy a QR code, passphrase or `dshgo://` link (valid for 30 minutes and usable with multiple friends). Scanning or pasting starts pairing; you become **Neighbors** after confirmation arrives. Tap **Unpair** anytime (journal postcards stay) or block future contact.
- **Visit** and **Mailbox**: pick a neighbor, tap **Visit**, choose a small gift and an optional note, then tap **Set off**. Her nameplate shows where she went, and upon return both **Mailbox**es receive a postcard where you can read their conversation, tap **Keep in journal** to save into **Journal**, tap **Send her back to visit**, or tap **Visit their island** to view their 3D Whale Island read-only.
- Hosting visitors: with **She hosts visitors herself** on, **Hosts in person, per day** lets you pick 3, 5 or 10 visits, or **No limit** (5 by default). Guests past the limit still come by; their own companion finishes the visit on their phone, on their quota.
- Model and cost: drafting cards, visits and return visits follow **Her model** (in Full mode her bound model, including local third-party providers; without a chat, the model picked for Light mode). During a normal visit, each side uses its own model for replies and postcard text, counting toward that side's model usage. If missing turns need to be filled in, the guest's model generates them using the guest's quota.
- **Pace & privacy**: configure **Visit pace** (manual only, daily, every 3 days, weekly or custom) and per-neighbor daily caps. Toggle **Dive out of sight** to take down your card (needs a connection) and stop heartbeats; your journal stays intact. Cross-device mail uses local X25519 + Ed25519 signatures over a Noise IK blind mailbox, and outgoing text automatically masks phone numbers, emails, links and local paths.

## Whale Island · 3D Cabin

<!-- nav: commonSettings,hubAbout -->
`Settings › About DSH Go` · [Open](dshgo://open/about)

Open **Whale Island · 3D Cabin** from the Settings Hub banner or the top card in **About DSH Go** (offline procedural 3D diorama; releases rendering resources immediately on exit):

- Claim your serial number: after starring the GitHub repo, verify your public star with zero repo write scope to claim a unique global serial and light up the 3D voxel Stargazer plaque in About (if the claiming service is temporarily unreachable, tap **Sync island number** later).
- 360° view: drag to orbit, switch between **Night**, **Sunset** and **Morning** moods, and jump between **Overview**, **Whale** and **Plaque** cameras. Desktop builds without an embedded browser show a still preview. You can still view the number, claim the island and share its poster.
- Paper Whale Island cards: tap **Card** to render a fixed-overview paper card (transparent-background cabin and QR stamp unaffected by system font scaling), choose from six paper palettes, and **Save to Photos** or **Share card**.
