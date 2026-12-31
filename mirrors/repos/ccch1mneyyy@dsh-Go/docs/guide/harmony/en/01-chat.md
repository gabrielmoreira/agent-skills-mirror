# Chat

Ask the AI anything, send images and files, and steer or stop it while it works. Chats belong to the current host: switch hosts and the list shows that host's chats.

## Start a new chat

<!-- nav: chatChats,commonNewChat -->
`Chats › New chat`

Tap the menu button at the top left of the chat (or swipe in from the left edge) to open the chat list, then tap **New chat**. There's also a new-chat button at the top right of the chat.

Type your message and tap the send button. The chat is created when you send the first message, so opening a new chat never leaves an empty one behind. With a hardware keyboard, Enter adds a line break and Ctrl+Enter or ⌘+Enter sends by default; you can switch Enter to send in Settings (see Hardware keyboard below).

If a preset plugin fails to load when creating a chat and another preset is available, tap **Change** in the error message. Pick a preset for this chat only. Your text, attachments and model choice stay in place. Tap Send when ready. The host default stays the same.

For a longer draft, hold `+` until it turns into `↑`, then release to edit in full screen. Slide away to cancel. A quick tap still opens the attachment menu. Enter adds a line break and send shortcuts are disabled. Tap **Done** or go back to keep your draft, references and attachments. Send from the regular message box when ready.

## Choose a model

On a phone, tap into the composer, then tap the model under it. On a tablet or wider screen, tap the model capsule at the top right. Either way opens **Choose model**. Tap a model to switch right away; if it supports levels, pick one under **Thinking effort**. Typing `/model` in the composer opens it too. **Manage models** at the bottom goes straight to the models page in Settings; to add and manage models, see [Models and providers](02-models.md).

## Images, files and voice

Tap the plus button next to the composer and choose **Photos**, **Take photo** or **File**. Attach up to 20 items per message. Split larger selections across messages. Some hosts accept fewer images or a smaller total size. Under **This chat** in the same panel you can change this chat's **Permissions** and turn **Plan mode** on or off; while system actions are on, a **System actions** card is there too, and **Confirmation** in it opens their page.

After taking a photo, tap **Use original** to add it to the draft or **Retake** to try again. Drag the edges or corners to crop, or choose a fixed ratio. Drag inside the frame to move it. The rotate button turns the photo 90° clockwise. Tap **Done** to add the result to your draft. Send it when ready.

- On DSH Remote, **File** appears when the host's Remote plugin supports uploads. The normal 200 MB per-file attachment limit applies, while the host checks its plugin version and network path (Relay/TURN typically allow up to 20 MB). Files upload in chunks to the current chat's working folder and auto-rename on collision without overwriting; if an upload fails, the message is not sent. Older hosts accept images only — update their Remote plugin and reconnect.
- If the current model can't view images, they're sent to the AI as files. Switch to a vision-capable model to let the AI see them.

Tap an image to view it full screen: pinch to zoom up to 8x, or double-tap to zoom to 2.5x and double-tap again to fit. Swipe left or right through images in the same attachment group, reply or tool output; tool image reads also preview inline in the chat stream, with thumbnail strips on folded tool groups and turn summaries. Workspace and web images in a reply form separate groups; while zoomed in, dragging pans instead of swiping. Save and the long-press menu apply to the current picture.

Open a `.docx` file to read its text, lists and tables. Text preview omits images and original layout. If your host supports conversion, tap the PDF icon to check the layout or the text icon to return to the text. Remote hosts with conversion support open the PDF first and download the original only when you switch to text. Sharing and saving always use the original file.

Open a `.pptx` file to read text, lists and tables in slide order. Text preview omits images, the original layout and speaker notes. Hosts that support conversion open the PDF first. Tap the text icon to download the original and read the slide text.

When the composer is empty, press and hold it or the microphone to speak. Lift your finger to stop recording. The transcript goes into the composer without being sent. If there’s already text, a long press still selects it. To paste with a long press, open [Voice settings](dshgo://open/voice) and turn off **Hold the empty message field to talk**. You can still hold the microphone to speak.

To dictate hands-free, tap the microphone, then tap Stop when you’re done. With a draft, hold Send to keep talking (while the AI works, choose **Keep talking** in the menu); the transcript is inserted at the cursor. Cancel to restore the draft.

When signed in to DeepSeek or using an API key, DeepSeek's recognizer is used by default (audio is sent to DeepSeek; you're told the first time); otherwise the system's recognition is used. If unavailable, **Change** on the notice opens Voice settings.

## Read aloud and voice calls

Open the call transcript to type a message, even while muted. Minimize the call to read the chat. Use the call bar to mute, restore or hang up. Switching hosts ends the call. Voice settings let you hide the voice input and call buttons separately.

Under each reply there is a **Read aloud** key: tap to hear the reply, tap again to stop. It's also in the reply's long-press menu and on Tavern character messages. Code blocks, tables and raw URLs are skipped. DeepSeek's voice is used by default (billed to your signed-in DeepSeek account, or the API key in Settings when signed out); you can also switch to the phone's own voice, which costs nothing and works offline:

<!-- nav: commonSettings,voiceSettingsTitle,speechVoiceTitle -->
`Settings › Voice › Reading voice` · [Open](dshgo://open/voice-reading)

**Voice call** in the plus panel opens a call: speak and pause to send, and answers are read as they stream. Speaking while the AI talks interrupts it to listen (turn off **Interrupt by speaking** in Settings); tap the center orb to skip a reply. Controls at the bottom are **Mute**, **Hang up** and **Speaker** / **Earpiece**, and approval or question cards appear right on the call screen. The top-right button changes **Call background** (**Deep sea**, **My picture**, or your **Companion**). **Keep call in background** is on by default, using a continuous background task to keep calls alive when switching apps or locking the screen (if the system denies or revokes the task, calls still end in the background); turn it off in Settings or Call settings. Live captions come from HarmonyOS's on-device recognizer (Mandarin) with no download needed; the text sent to the AI still uses the recognition mode in Voice settings (cloud modes upload the recording).

## Create images and video

When the current host has the image and video plugin, the plus panel adds a **Create** tile. Tap it to enter create mode: a capsule above the composer shows settings such as "Image · 3:4 · 2 images". Tap the capsule to switch type, model, aspect, count and quality (plus duration and sound for video), or tap × to leave create mode while keeping your text. You can also just ask the AI, "draw a cat napping on the windowsill".

Add reference images from the plus panel as usual; for video, the first image is the **First** frame and the second is the **Last** frame.

- Results show **AI-generated**, the model, aspect and an estimated cost when available; tap any image to swipe through the batch full screen.
- Under images you can save, share or **Regenerate**; More has **Edit**, **Copy prompt** and **Details**. If a prompt fails moderation, tap **Revise** to edit it in the composer; if an image fails to load, **Reload image** re-reads the file without generating again or charging again.
- Tap a video for in-app playback, pause and seeking (if it won't play, tap **Open in another app**); saving to the gallery asks for system confirmation each time. Remote videos download only when you open them.

If the host lacks the plugin, **Create** offers **Install on this host**. Configure providers and API keys in [Settings](10-settings.md):

<!-- nav: commonSettings,mediaSettingsTitle -->
`Settings › Images and video` · [Open](dshgo://open/media)

## Commands

In a new chat, `/` can show skills recently read on this connection for the same account, working directory and preset. Choosing one fills in the composer. With no preview, you can type `/skill-name task` directly. The host reads the full list once a chat exists.

Type `/` in the composer for commands, or `@` to reference a file or another chat. Common commands:

- `/compact`: compact earlier turns to free up context.
- `/export`: export this chat's full history as a ZIP to share, or save where you choose in the system dialog.
- `/plan`: enter or leave Plan mode.
- `/goal`: set or view the goal for a long-running task.
- `/permission`: switch the permission preset.
- `/new`, `/model`, `/features`: new chat, choose model, all features.

## Steer or stop the AI while it works

Sending while the AI is replying is a **Steer** (does not interrupt; the AI sees it next step). Hold the send button to choose a **Send mode**:

- **Steer**: the AI sees it next step without interrupting
- **Interrupt and send**: stops the current task and handles this first
- **Queue**: sends after this turn finishes

Steered and queued messages sit at the bottom of the chat where you can **Send now**, **Steer instead** or **Undo** back into the composer. When the composer is empty during a reply, Send becomes Stop; stopping lets queued messages start the next turn. If a turn fails mid-way, tap **Continue** or **Retry** directly; when a file search cannot read some folders, the step notes that results may be **Incomplete**.

## Timeline (task tree and mid-run controls)

On DSH 0.3.0 or newer hosts, multi-step work shows a **Timeline** bar above the composer with the active task title and progress percentage. Tap it to open **Tasks** and **Reports**:

- Inspect the full task tree (**In progress**, **Not started**, **Done**, **Blocked**, **For you to do**, **Still uncertain**) and periodic progress reports.
- On supporting hosts, **Pause** or **Resume** a single task or the whole plan (DSH stops at a safe checkpoint and keeps progress), adjust **Priority**, or send a **Note** that DSH reads and answers at a safe point.

## Answer questions and approvals

If the engine reports that an interrupted question has an unknown outcome, the app keeps the matching answer as an unsent draft in the current chat. Check the conversation before editing and resending it. The app never resends the answer automatically.

- Question cards: choose an option or tap **Other answer**, then **Submit**. When exactly one question is waiting and there is no pending approval, attachment, quote or create mode, you can reply directly in the composer (**Send text as an answer** stays shown); with attachments, a quote, create mode or another hold-Send mode it sends a normal message. An **Answered** receipt stays in the chat.
- Approval cards: review the command, files and reason, then tap **Allow once** or **Decline**. **Allow for chat** approves waiting and future ordinary tool approvals in this chat and shows **Auto-approving** above the composer (tap to turn off; resets on app restart). Chats in **Full access** or **Auto review** also show a permission pill above the composer; new-chat defaults live in [Settings](10-settings.md).
- Scheduled-task authorization: creating or editing a scheduled task on the patched engine always asks for a separate "授权 / Authorize" confirmation — **Full access**, **Auto review** and chat auto-approval do not bypass it. See [Automations](18-schedules.md).

## Copy, quote and regenerate

The action row under a reply copies, shares, branches and regenerates in one tap. Tap any message to reveal or hide its timestamp (and model name on AI replies) without interfering with text selection, links, or code actions. When an AI reply contains a complete `html` code block, the card renders an inline interactive web page preview, with one-tap fix if the page hits errors. Hold an AI reply for **Copy**, **Select text**, **Quote**, **Share**, **Regenerate** and **Branch here** (plus any native plugin actions). You can also select any passage in a message and tap **Quote** to quote just that excerpt. See [Sharing and replay](07-sharing.md) for sharing rules.

In **Settings**, open **Interface**. Under **Chat**, move **Branch here** and **Regenerate** to **More** independently. Copy, share and read aloud stay in place.

After you set model prices, the second billed turn and later replies show an estimated total up to that turn. **Loaded total** covers only the loaded history. The sum stops at missing usage or prices, multiple models in one turn or different currencies.

Hold your sent message text and tap **Edit and resend** in the toolbar, or **More** for the full menu.

- **Regenerate**: available on the last reply only (not while replying, steering/queueing, or when the question had file attachments). The notice offers **Back to original chat**.
- **Edit and resend**: loads your message into the composer (re-add attachments if needed). Tap **Back to original chat** on the notice to cancel before sending; sending adds a new version while keeping the original.
- In-place versions: both actions keep versions under the same chat entry. Tap **Previous reply version** or **Next reply version** under the reply (or under your message for edits) to switch and continue from that version. Deleting the chat deletes only the selected version; version indexes stay on this device.
- **Branch here**: creates a separate chat and leaves the original unchanged.

## All features

The round button at the bottom of the chat list opens **All features** for DSH Web features on the phone; see [All features](14-all-features.md).

## Organize the chat list and Days you came by

Swipe right on a chat to archive or delete it. Deletion requires confirmation. In a long chat, tap the up arrow to jump to your previous loaded message. Tap the arrow by the reasoning header to collapse it to one line while the reply is still streaming.

- **Days you came by**: tap the active-day header at the top of the drawer to open the **Days you came by** monthly bubble calendar, the past-year conversation heatmap, and live GitHub Star count.
- Single and batch actions: hold a chat for **Pin**, **Rename**, **Move to folder**, **Share**, **Select**, **Archive** and **Delete permanently**.
  - **Archive**: stops an active turn; tap **Undo** within 4 seconds to restore it untouched (leaving the app archives immediately). Find archived chats in **Search chats** and tap **Restore and open**.
  - **Delete permanently**: removes the chat record and its subagent chats from the host and cannot be undone. Working folders, produced files, branches, shared attachments and cloud shares stay (delete cloud shares separately). Running chats must be stopped first; chats with scheduled tasks are refused; older unsupported hosts report unsupported and never silently fall back to archive. Batch **Delete** stops the rest of the batch if the connection drops mid-way — refresh before retrying.
- Filter and folders: filter at the top by **All**, **Running**, **Pending** and **Unread**; the ⋯ at the end of the folder row sorts by **Recent activity** or **Date created**, with **New folder** and **Manage folders**.

## Swipe-left shortcuts and chat side panel

<!-- nav: commonSettings,hubSettingsInterface,hubQuickPanel -->
`Settings › Interface › Swipe-left shortcuts`

Swipe right to left over a chat to slide in **Shortcuts** (horizontally scrollable code blocks and tables still scroll first; disabled when the drawer is pinned on wide screens). You can turn off **Open with a left swipe** and pick or reorder bottom entries under **What it lists** (**Plugins**, **Local engine** and **Settings** by default).

With a chat open, the panel shows **Info** and **Plugins** tabs, with terminal and full chat details at the top right:

- **Basics**: full title (tap to rename), time, steps, changed files, output speed (tokens/sec), context use and tokens spent — each number jumps to its tab in chat details. On the Trajectory tab of **Chat details**, finished turns start collapsed with their start time; tap a turn card to jump straight back to that turn in chat, or tap the right-hand arrow to expand its steps.
- In **Trajectory**, tap **Your questions** to filter individual prompts by date or keyword, including follow-ups in the same turn. Tap one to jump back to it. Load earlier turns if needed.
- Use **Browser** at the top right of the panel to open an HTTP or HTTPS address. The agent does not receive the address or page contents.
- In a connected external agent chat, open Files in the side panel or All features to browse the working folder, search names, preview, share or save files. This requires a host with file browsing support. Workspace links and file cards in replies read from that same host. After switching hosts or chats, reopen Files in the new chat.
- Open Chat details in All features to review loaded turns and tool timings. When an agent edits files, the Changes tab lists the edits. Open Output files to find workspace documents mentioned in loaded replies.
- Quick controls: workspace, **Runs on** (choose whether this chat runs commands and reads/writes files on this host or a chosen folder on an SSH host), model, thinking depth, permissions, plan mode, agent preset, host and DSH version; model, thinking depth, permissions and plan mode can be changed right here.
- GitHub PR tracking: when the workspace is a GitHub repo and its branch has a pull request, a **PR** row shows state (open/draft/closed/merged) and CI status dot. Tap for failed checks (with the rest folded up to 100), review/merge status and Open on GitHub; closed or merged PRs show only while the branch's current commit is in them. Public repos need no sign-in (60 req/hr, 5-minute refresh); private repos can sign in to GitHub (`repo` scope, token kept on device, refreshes every minute and after each turn).
- Status cards: **Progress** (goal and open to-dos), **Background jobs** (running first; tap for output) and **Subagents** appear when present; tap a card title to open chat details.
- **Plugins**: holds all plugin panels (switch along the top when there are several), with your shortcut entries at the bottom.

## Hardware keyboard

Focus the chat composer before using shortcuts:

- By default, Enter adds a line break and Ctrl+Enter or ⌘+Enter (including keypad Enter) sends. Enable the switch below to send with Enter and use Shift+Enter for a line break:

<!-- nav: commonSettings,hubSettingsInterface,hubHardwareEnterSends -->
`Settings › Interface › Send with hardware Enter`

- Sending requires a connected host and text or attachments, and pauses during voice input or IME composition.
- While the AI is replying, press Esc twice within half a second to stop the turn (holding Esc doesn't count; one press stays in the composer).
- With the `@` picker open, ↑ / ↓ select, Enter or Tab inserts, and Tab opens a selected folder. Esc closes the picker first; press Esc twice afterwards to stop a reply.
