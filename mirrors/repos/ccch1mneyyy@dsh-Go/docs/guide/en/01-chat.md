# Chat

Ask the AI anything, send images and files, and steer or stop it while it works. Chats belong to the current host: switch hosts and the list shows that host's chats.

## Start a new chat

<!-- nav: chatChats,commonNewChat -->
`Chats › New chat`

Tap the menu button at the top left of the chat (or swipe in from the left edge) to open the chat list, then tap **New chat**. There's also a new-chat button at the top right of the chat.

Type your message and tap the send button. The first message normally creates the chat. You can also create it earlier to set up a team. Opening the new chat page alone leaves no empty chat behind. With a hardware keyboard, Enter adds a line break and Ctrl+Enter or ⌘+Enter sends by default; you can switch Enter to send in Settings (see Hardware keyboard below).

If a preset plugin fails to load when creating a chat and another preset is available, tap **Change** in the error message. Pick a preset for this chat only. Your text, attachments and model choice stay in place. Tap Send when ready. The host default stays the same.

For a longer draft, hold `+` until it turns into `↑`, then release to edit in full screen. Slide away to cancel. A quick tap still opens the attachment menu. Enter adds a line break and send shortcuts are disabled. Tap **Done** or go back to keep your draft, references and attachments. Send from the regular message box when ready. You can also touch and hold in the regular composer to undo or redo recent edits.

With an empty composer, tap `+` to see quick commands available on the host. Tap one to fill the composer, add any arguments, then send it when ready.

If a send times out and the app says the host may have received your message, check the chat before retrying. This helps avoid running a task twice.

## Choose a model

On a phone, tap into the composer, then tap the model under it. On a tablet or wider screen, tap the model capsule at the top right. Either way opens **Choose model**. Tap a model to switch right away; if it supports levels, pick one under **Thinking effort**. Typing `/model` in the composer opens it too. **Manage models** at the bottom goes straight to the models page in Settings; to add and manage models, see [Models and providers](02-models.md). Long model names wrap and the list switches to one column when needed.

## Images, files and voice

In a phone shortcut or voice assistant, URL-encode the transcription and open `dshgo://ask?q=text`. For example, `dshgo://ask?q=Plan%20my%20day` appends “Plan my day” to the current native chat draft, keeping existing text and attachments. Review the message and tap Send. Keep secrets out of links.

Tap the plus button next to the composer and choose **Photos**, **Take photo** or **File**. Attach up to 20 items per message. Split larger selections across messages. Some hosts accept fewer images or a smaller total size. Under **This chat** in the same panel you can change this chat's **Permissions** and turn **Plan mode** on or off; while phone control is on, **Confirmation** is there too.

After taking a photo, tap **Use original** to add it to the draft or **Retake** to try again. Drag the edges or corners to crop, or choose a fixed ratio. Drag inside the frame to move it. The rotate button turns the photo 90° clockwise. Tap **Done** to add the result to your draft. Send it when ready.

Before sending, tap a still image in the draft and choose **Crop**. Drag an edge or corner and tap **Done**. Only that attachment changes. The original stays intact. A square thumbnail with an × above your draft is an unsent attachment, including screenshots inserted by your keyboard. Tap it to preview or tap × to remove it.

To keep the entire image, select **Highlight area** in the crop editor and move the red box over the detail.

On Android or iPhone, copy an image, open the plus panel or long-press the message field, then tap **Paste image**. Review the attachment before sending. If your Android screenshot tool lets you copy an image, you can paste it while Photos is still updating.

On Windows, copy an image file in File Explorer or a screenshot from a capture tool, click the message field, and press `Ctrl+V`. Review the attachment and add a message before sending. When the window is wide enough, use **Expand chat list** or **Collapse chat list** at the top left to show or hide the sidebar.

For a local conversation on this PC, click a file link in a reply and open its file menu. Choose **Open** to view a document in its default app or **Open in file manager** to locate the original in File Explorer. Remote files and image snapshots from earlier turns have no local original to locate.

On Android, choose DSH Go in “Open with” for a PDF, Word, Excel or PowerPoint file from another app. The app adds it to a new chat draft for you to review before sending.

On Android and iOS, web links in native replies and web search sources open in a browser tab inside the app when available. Go back to return to the chat. If the tab cannot open, the app tries the external browser. Opening a link does not send the page to the model.

When you follow a directory link in a native chat, the file browser opens that folder if the host confirms it is a directory in the current workspace. This leaves other projects untouched.

Tap **Sort and display** in the top right of the workspace file list to sort files by name, modification time or size. You can also hide files and folders whose names start with a dot. Folders stay first. Files without a modification time follow those with known dates when sorting by time.

After opening a workspace file, look for **Recently viewed** in the root directory and in the + panel of this chat. Swipe to reopen a file. The clear button at the end removes the history for this chat. The current connection remembers the last five files and shows only paths for this chat and its current working directory. Disconnecting clears the list.

Open a `.docx` file to read its text, lists and tables. Text preview omits images and original layout. If your host supports conversion, tap the PDF icon to check the layout or the text icon to return to the text. Remote hosts with conversion support open the PDF first and download the original only when you switch to text. Sharing and saving always use the original file.

Open a `.pptx` file to read text, lists and tables in slide order. Text preview omits images, the original layout and speaker notes. Hosts that support conversion open the PDF first. Tap the text icon to download the original and read the slide text.

To use a team for the first message, open a new chat on a DSH host that supports teams. Tap the plus button and choose **Create chat and set up team**. This creates the chat and keeps your draft. Turn on team mode, then return to the composer to send your message.

If the host supports teams, tap the plus button in an existing DSH conversation and choose **Agent team** under **This chat** to see members and tasks or turn on team mode. Opening the page leaves team mode unchanged.

In Android split screen, drag a file from an app that supports drag and drop into an open native chat. If you switch chats while the file is copying, it stays with the draft you dropped it on.

- On DSH Remote, **File** appears when the host's Remote plugin supports uploads. The normal 200 MB per-file attachment limit applies, while the host checks its plugin version and network path (Relay/TURN typically allow up to 20 MB). Files upload in chunks to the current chat's working folder and auto-rename on collision without overwriting; if an upload fails, the message is not sent. Older hosts accept images only — update their Remote plugin and reconnect.
- If the current model can't view images, they're sent to the AI as files. Switch to a vision-capable model to let the AI see them.

Tap an image to view it full screen: pinch to zoom up to 8x, or double-tap to zoom to 2.5x and double-tap again to fit. Swipe left or right through images in the same attachment group, reply or tool output; tool image reads also preview inline in the chat stream, with thumbnail strips on folded tool groups and turn summaries. Workspace and web images in a reply form separate groups; while zoomed in, dragging pans instead of swiping. Save and the long-press menu apply to the current picture.

When the composer is empty, press and hold it or the microphone to speak. The bars and timer show the audio level and recording time. Lift your finger to stop recording, or slide up to cancel. By default, the transcript goes into the composer. To send it directly, enable **Send dictated text on release** in [Voice settings](dshgo://open/voice). Sending requires an empty draft at the start, a final transcript and a release. If system dictation finishes early, you can still slide up to cancel before lifting your finger. If recognition is incomplete or you have attachments, review the draft and send it yourself. If there’s already text, a long press still selects it. To paste with a long press, open [Voice settings](dshgo://open/voice) and turn off **Hold the empty message field to talk**. You can still hold the microphone to speak.

To dictate hands-free, tap the microphone, then tap Stop when you’re done. With a draft, hold Send to keep talking (while the AI works, choose **Keep talking** in the menu); the transcript is inserted at the cursor. Cancel to restore the draft.

On iPhone and iPad, dictation uses the system recognizer by default. You can select a different service in Voice settings. In **Automatic** mode, the app prefers DeepSeek when you’re signed in or have an API key. It tells you before sending audio to DeepSeek for the first time. Otherwise it uses a voice model or the phone’s service. If unavailable, **Change** on the notice opens Voice settings.

For Android offline dictation, first download the Chinese and English **Streaming recognizer** under **Live captions** in [Voice settings](dshgo://open/voice). Then turn on **Offline dictation in the message box**. The phone transcribes your audio locally, even when the host is disconnected. Review the draft and send it manually. If you remove the model or it becomes unavailable, the app prompts you to check the settings. It never switches to cloud dictation automatically. Calls still use your selected recognition service.

On Android, **System** dictation follows the app language. If the app follows the system, dictation uses the language and region configured for DSH Go in Android. If the recognizer reports that a language is unavailable, check its language pack. If the recognition service stops responding, tap **Change**. You can dismiss the brief message above the composer with a tap or tap the microphone to retry immediately.

## Read aloud and voice calls

Reading aloud skips companion stage directions such as `[emotion:happy]` and `[action:nod]` and keeps the words around them.

Open the call transcript to type a message, even while muted. Use the system back button to minimize the call and read the chat. Use the call bar to mute, restore or hang up. In an existing chat, you can review pending approvals as soon as the call opens, even before you speak. Switching hosts ends the call. Voice settings let you hide the voice input and call buttons separately.

Tap **Read aloud** under a reply. In the main chat on Android and iOS, tap the pause button to pause after the current segment or buffered audio finishes. **Resume reading** continues from there, reusing the audio already generated. **Stop reading** clears the queue, so the next reading starts from the beginning.

In an existing DSH chat on your phone, tap the plus button and turn on **Read replies automatically**. The system voice reads the final reply to each new turn you start while this chat is in the foreground. Switching chats or hosts turns this option off. History, reconnects and queued prompts do not trigger playback. Manual reading still uses your selected voice.

**Read aloud** is also in the reply's long-press menu and on Tavern character messages. Code blocks, tables and raw URLs are skipped. DeepSeek's voice is used by default (billed to your signed-in DeepSeek account, or the API key in Settings when signed out). To switch to the phone's own voice or another service:

<!-- nav: commonSettings,voiceSettingsTitle,speechVoiceTitle -->
`Settings › Voice › Reading voice` · [Open](dshgo://open/voice-reading)

If a **Custom HTTP** voice switches to the system voice during a long reading, return here to check the most recent failed request’s status code. For HTTP 429, check the service’s concurrency limit and remaining quota before trying a preview later. A successful preview clears the notice.

**Voice call** in the plus panel opens a call: speak and pause to send, and answers are read as they stream. Speaking while the AI talks interrupts it to listen (if speaker echo interrupts a reply, turn off **Interrupt by speaking** in call settings); tap the center orb to skip a reply. Controls at the bottom are **Mute**, **Hang up** and **Speaker** / **Earpiece**, and approval or question cards appear right on the call screen. The top-right button changes **Call background** (**Deep sea**, **My picture**, or your **Companion**). **Keep call in background** is on by default so calls stay live when switching apps or locking the screen (Android shows an ongoing call notification with mute and hang-up); turn it off in Settings or Call settings to end calls in the background.

Calls need a service that accepts a recorded utterance. With **Voice model** or **Another cloud service**, calls use only your chosen service. If it is unavailable, check its settings or choose a different method. With **Automatic** or **System**, calls try DeepSeek first and then the engine’s voice model. The phone’s system dictation works in the composer.

On Android, voice calls use the system audio settings permission to switch between the earpiece and speakerphone. Hanging up releases call mode. When using the earpiece, adjust the call volume with the volume keys during a call. Microphone access still requires separate permission.

On Android 10 and newer, if you see **Mic paused by the system**, check whether another app is using the microphone. Return to the call and wait for the message to clear before speaking. If you muted the call yourself, mute stays on when the system restores the microphone.

While a call is listening, the display reacts to microphone input even before the first sentence is recognized.

If an Android call misses your speech, turn on **Detect speech by volume** in call settings and start another call. This option is off by default. It uses volume and pauses to detect speech. Background noise can also reach the selected recognition service, so try it in a quiet place.

Choose **End idle calls after (minutes)** in [Voice settings](dshgo://open/voice) or in the call settings. It is off by default. Choose 5, 10, 30 or 60 minutes. The timer runs only while the call waits for you to speak. Speech resets it, and time spent recognizing speech, waiting for a reply or playing it back does not count.

## Create images and video

When the current host has the image and video plugin, the plus panel adds a **Create** tile. Tap it to enter create mode: a capsule above the composer shows settings such as "Image · 3:4 · 2 images". Tap the capsule to switch type, model, aspect, count and quality (plus duration and sound for video), or tap × to leave create mode while keeping your text. You can also just ask the AI, "draw a cat napping on the windowsill".

Add reference images from the plus panel as usual; for video, the first image is the **First** frame and the second is the **Last** frame.

- Results show **AI-generated**, the model, aspect and an estimated cost when available; tap any image to swipe through the batch full screen.
- Under images you can save, share or **Regenerate**; More has **Edit**, **Copy prompt** and **Details**. If a prompt fails moderation, tap **Revise** to edit it in the composer; if an image fails to load, **Reload image** re-reads the file without generating again or charging again.
- Tap a video for in-app playback, pause and seeking (or open in another app if playback fails). Local videos extract a first-frame poster automatically; remote videos download only when you open them.

If the host lacks the plugin, **Create** offers **Install on this host**. Configure providers and API keys in [Settings](10-settings.md):

<!-- nav: commonSettings,mediaSettingsTitle -->
`Settings › Images and video` · [Open](dshgo://open/media)

## Commands

Turn on **Equal-width shortcuts** on the Interface page in Settings to share the space above the composer evenly. Scroll sideways for longer labels. Permissions stay on the left. Each host remembers this setting and the recent-first order separately.

In a new chat, type `/` or open Skills from All features to preview skills recently read on this connection for the same account, working directory and preset. Choosing one fills in the composer. With no preview, you can type `/skill-name task` directly. The host reads the full list once a chat exists.

To insert a skill while writing, type `/` after a space, line break or Chinese character and pick a skill. The composer keeps the text around the cursor and adds any needed spaces. Only skills appear here, and the text goes out as a regular message.

On the local engine, tap **Import skills** (+) at the top of **Skills**. Choose a `SKILL.md` with a `name` field in the front matter or a `.dshgo` profile that includes skills. This imports only skills. Review the files and any replacements before confirming.

Replacing a skill backs up its folder in `/root/.dsh/backups/` and replaces the entire local copy under `/root/.dsh/skills/`. Importing only `SKILL.md` drops any companion scripts and references. Use a profile that includes them if needed. When customizing an app-provided skill, remove the comment starting with `# dsh-go:managed` from its front matter to keep the engine from updating your copy on startup.

In an existing chat, open **Skills** from **All features** and tap **Refresh skills** to read the current host’s list again. Open a skill to copy its path. If the host supplies a path and allows access, tap **View SKILL.md** to preview the full instructions. Cached previews in a new chat do not open files.

Type `/` in the composer for commands, or `@` to reference a file or another chat. Common commands:

- `/compact`: compact earlier turns to free up context. You can keep sending messages when context is nearly full. For remote hosts, the usage sheet shows a command only if the host offers it or supports background compaction. It prefers a no-argument `/acompact` registered by the host. On remote hosts with background compaction, you can check progress and cancel. The app waits up to 30 minutes for a synchronous command on older hosts.
- `/export`: export this chat's full history as a ZIP to share or save to Downloads. On Android, tap **Save to file** to choose where to save it.
- `/plan`: enter or leave Plan mode.
- `/goal`: set or view the goal for a long-running task.
- `/permission`: switch the permission preset.
- `/new`, `/model`, `/features`: new chat, choose model, all features.

## Steer or stop the AI while it works

<!-- nav: commonSettings,hubSettingsInterface,hubQueueDuringTurn -->
`Settings › Interface › Queue messages while generating`

In a DSH chat, sending a message during a reply defaults to **Steer**. Turn this setting on to queue it until the reply ends. Hold Send to choose how to send just this message.

- **Steer**: the AI sees it next step without interrupting
- **Interrupt and send**: stops the current task and handles this first
- **Queue**: sends after this turn finishes

Steered and queued messages sit at the bottom of the chat where you can **Send now**, **Steer instead** or **Undo** back into the composer. When the composer is empty during a reply, Send becomes Stop. Stopping the current turn can start the next queued message. To stop both, undo queued messages first. If a turn fails, tap **Continue** or **Retry** when available. If the original attachment is unavailable, attach it again before sending. When a file search cannot read some folders, the step notes that results may be **Incomplete**.

If the host cancels your interjection as a turn stops and neither echoes it nor puts it back in the queue, the app keeps your message and attachments for you to review. For a retained message, choose **Edit and resend** or **Discard**. Discard removes that local copy only. It leaves the current draft and any message the host already received intact.

If you lose the connection after sending a message to an external agent, the app checks the chat history and queue when it reconnects. If delivery is still uncertain, check both before deciding whether to resend. The app won’t resend that message automatically.

Native chats show recent messages first and load earlier ones as you scroll up. If the next page contains only internal records such as compaction copies, tap **Load earlier turns** at the top to keep reading.

In a native chat, if progress stalls for 10 seconds while receiving or preparing a large chat, tap **Sync again** to restart the download. After a network change the app resumes syncing once it reconnects. If no history has started downloading after 10 seconds when opening a chat, tap **Load recent messages first**. Scroll up for earlier messages.

## Timeline (task tree and mid-run controls)

On DSH 0.3.0 or newer hosts, multi-step work shows a **Timeline** bar above the composer with the active task title and progress percentage. Tap it to open **Tasks** and **Reports**:

- Inspect the full task tree (**In progress**, **Not started**, **Done**, **Blocked**, **For you to do**, **Still uncertain**) and periodic progress reports.
- On supporting hosts, **Pause** or **Resume** a single task or the whole plan (DSH stops at a safe checkpoint and keeps progress), adjust **Priority**, or send a **Note** that DSH reads and answers at a safe point.

When the host reports tool calls inside `run_code`, expand the step to see them. Tap a child call to inspect its arguments and text output.

## Answer questions and approvals

Tap the question summary above the composer to return to the form. If a single question is timed and the host reports the time left, the summary shows a countdown. Reaching zero never submits an answer. The host decides when the question expires.

If a question is interrupted with an unknown outcome or expires without an answer, the app keeps the matching reply as an editable draft in this chat. It checks the host’s result even if the connection dropped before the receipt arrived. Review the conversation before resending. The app never resends the reply automatically.

If the host still accepts an answer after a timeout, tap **Still open** above the composer and submit your answer in the original chat. The card hides while the answer is queued and returns if the answer is withdrawn. You can keep sending new messages as usual.

- Question cards: choose an option or tap **Other answer**, then **Submit**. Tap a selected single-choice option again to clear it and keep your typed answer. When exactly one question is waiting and there is no pending approval, attachment, quote or create mode, you can reply directly in the composer (**Send text as an answer** stays shown); with attachments, a quote, create mode or another hold-Send mode it sends a normal message. An **Answered** receipt stays in the chat.
- Approval cards: review the command, files and reason, then tap **Allow once** or **Decline**. **Allow for chat** approves waiting and future ordinary tool approvals in this chat and shows **Auto-approving** above the composer (tap to turn off; resets on app restart). Chats in **Full access** or **Auto review** also show a permission pill above the composer; new-chat defaults live in [Settings](10-settings.md).
- Tool details distinguish declined and cancelled actions from **Approval unavailable**. If a subagent cannot request approval, you can request the action again in the main chat.
- Scheduled-task authorization: creating or editing a scheduled task on the patched engine always asks for a separate "授权 / Authorize" confirmation — **Full access**, **Auto review** and chat auto-approval do not bypass it. See [Automations](18-schedules.md).

## Copy, quote and regenerate

If a reply contains a host snapshot or a timestamped role marker, tap **Show possible context in the original reply** to read and copy the hidden text. Collapsing it leaves the host record intact.

The action row under a reply copies, shares, branches and regenerates in one tap. Tap any message to reveal or hide its timestamp (and model name on AI replies) without interfering with text selection, links, or code actions. When an AI reply contains a complete `html` code block, the card renders an inline interactive web page preview, with one-tap fix if the page hits errors. Hold an AI reply for **Copy**, **Select text**, **Quote**, **Share**, **Regenerate** and **Branch here** (plus any native plugin actions). You can also select any passage in a message and tap **Quote** to quote just that excerpt. See [Sharing and replay](07-sharing.md) for sharing rules. To follow up on a suggestion, select the part you want and tap **Insert into message**. The composer adds the selection at the cursor. Edit it before sending. Inserting it does not run anything.

In **Settings**, open **Interface**. Under **Chat**, move **Branch here** and **Regenerate** to **More** independently. Copy, share and read aloud stay in place.

After you set model prices, the second billed turn and later replies show an estimated total up to that turn. **Loaded total** covers only the loaded history. The sum stops at missing usage or prices, multiple models in one turn or different currencies.

If a reply ends with two or more single-line list items, wait for it to finish and tap **More** (⋯) below it. Choose an item under **Insert into message** to add it at the cursor and keep the rest of your draft.

<!-- nav: commonSettings,hubSettingsInterface,chatShowMessageTimes -->
`Settings › Interface › Always show message times`

Turn this on to keep the time visible below every message. When it’s off, tap a message to see the time.

<!-- nav: commonSettings,hubSettingsInterface,chatFoldLongMessages -->
`Settings › Interface › Collapse long messages`

Native chats show full messages by default. Choose 4, 8 or 12 lines to preview long prompts and completed final replies at that height. Tap **Read all** or **Show less** to switch views. Copying a whole message still copies all of it. The collapsed reasoning preview shows up to three headings or the first line if there are no headings.

On a phone or tablet, tap inline code in a finished reply to copy it. Linked code still opens the link. To select part of a reply, touch and hold the text and drag the handles.

In **Light** mode, very long replies loaded as you scroll back start with a text preview. Tap **Read all** to render the full tables, code and other content. The most recent page and search matches still follow your usual settings.

Hold your sent message text and tap **Edit and resend** in the toolbar, or **More** for the full menu.

If the host has reasoning translation enabled, hold a sent message or a finished reply in native DSH chat and choose **Translate** under **More**. Only then does the app send the prose to the translation service configured on the host. The translation appears below the original. Tap **View original** to hide it. Translated reasoning also stays open when you scroll away and back.

To translate new replies as they arrive, hold a finished reply and choose **More** → **Auto-translate new replies**. The host’s translation service receives the prose of newly completed replies that need translation. This excludes earlier messages, your prompts, reasoning and fenced code blocks. Choose **Stop auto-translation** in the same menu to turn it off. Leaving the chat or switching hosts also turns it off.

In Settings → Interface → Chat, turn on **Translate reasoning when I open it** to send each reasoning block you tap in a native chat to the current host’s translation service. The switch is off by default. Blocks that expand automatically stay local. Choose **View original** to keep reading the original when you reopen a block.

Turn on **Hide inline reasoning** under Appearance in Settings to hide reasoning bubbles in the chat list. Replies, tool steps and approvals remain available, and the transcript stays intact. If the host lists `reasoningDetails` under `hide` in `ui.json`, its reasoning bubbles stay hidden even when this local setting is off.

With **Collapse steps when done** on, only final replies stay visible by default. Turn on **Keep all replies when collapsed** under Appearance in Settings to keep intermediate replies visible while reasoning and tool details stay folded.

- **Regenerate**: available on the last reply only (not while replying, steering/queueing, or when the question had file attachments). The notice offers **Back to original chat**.
- **Edit and resend**: loads your message into the composer (re-add attachments if needed). Tap **Back to original chat** on the notice to cancel before sending; sending adds a new version while keeping the original.
- In-place versions: both actions keep versions under the same chat entry. Tap **Previous reply version** or **Next reply version** under the reply (or under your message for edits) to switch and continue from that version. Deleting the chat deletes only the selected version; version indexes stay on this device.
- In the ＋ panel, choose **Start a new chat with this context** to ask a separate question, even while the current turn runs. The new chat gets the history the host has saved so far, excluding text still streaming. Its messages stay separate. Use **Back to original chat** to switch back. The branch stays in the chat list until you archive or delete it. A manual branch with an inherited title takes the next number in the loaded chat list. The host names untitled branches automatically.
- **Branch here**: creates a separate chat and leaves the original unchanged.
- Choose **Branch before this message** from **More** on a message you sent. The new chat contains only the earlier messages. The original chat stays available.

## All features

The round button at the bottom of the chat list opens **All features** for DSH Web features on the phone; see [All features](14-all-features.md).

To hide the button on your phone, open **Interface** in Settings and turn off **Show the All features button** under **Chats**. The shortcut moves to **Capabilities** in Settings. To use a swipe instead, go to **Swipe-left shortcuts**, open **What it lists** and select **All features**.

## Organize the chat list and Days you came by

Choose **Import DeepSeek chats** in the workspace menu. Supported hosts accept an export ZIP and may also offer their signed-in DeepSeek account as a source. Stay connected during import. If you change hosts, reopen the importer from the destination workspace.

Swipe right on a chat to archive or delete it. Deletion requires confirmation. In a long chat, tap the up arrow to jump to your previous loaded message. Tap the arrow by the reasoning header to collapse it to one line while the reply is still streaming.

- Choose a message result in **Search chats** to locate the excerpt returned by the host. The app loads earlier pages as needed. If the same text appears several times, it picks the latest match. A title-only result opens the chat as usual.
- **Days you came by**: tap the active-day header at the top of the drawer to open the **Days you came by** monthly bubble calendar, the past-year conversation heatmap, and live GitHub Star count.
- Single and batch actions: hold a chat for **Pin**, **Rename**, **Move to folder**, **Share**, **Select**, **Archive** and **Delete permanently**.
  - Hold a pinned chat and use the up or down arrow to move it within its section. This device remembers the order for each host, even if you unpin and pin the chat again.
  - **Archive**: stops an active turn; tap **Undo** within 4 seconds to restore it untouched (leaving the app archives immediately). Find archived chats in **Search chats** and tap **Restore and open**.
  - **Delete permanently**: removes the chat record and its subagent chats from the host and cannot be undone. Working folders, produced files, branches, shared attachments and cloud shares stay (delete cloud shares separately). Running chats must be stopped first; chats with scheduled tasks are refused; older unsupported hosts report unsupported and never silently fall back to archive. Batch **Delete** stops the rest of the batch if the connection drops mid-way — refresh before retrying. By default only selected versions are deleted. Select **Also delete the other versions in these groups** to include the unarchived versions listed in the dialog. Versions created after the dialog opens are kept.
- Filter and folders: filter at the top by **All**, **Running**, **Pending**, **Unread** and **Completed**; the ⋯ at the end of the folder row sorts by **Recent activity** or **Date created**, with **New folder** and **Manage folders**. Turn on **Show chat times** to see the activity or creation time used for sorting. Pending, running and unread markers take priority.
- To manage edited or regenerated versions separately, open the list’s ⋯ menu and turn off **Group chat versions**. This preference is saved on this device for each host. You can still switch versions in the chat and turn grouping back on later.
- On hosts that share read progress, viewing a completed reply in the foreground updates the unread indicator on other devices connected to that host. Browsing the list leaves it alone. A host restart can clear shared progress. On older hosts and for chats without shared records, the app uses the time you last viewed the chat on this device.
- Long chats opened over Remote show download progress when the host sends the history in chunks. **Sync again** waits for an active download. **Cancel** stops the download and lets the host keep generating its reply. After cancellation, **Sync again** downloads the chat from the start.
- Browsing an idle, nonempty chat from a headless command-line run defers command and execution-host discovery when the host explicitly reports no preset. The updated built-in engine also releases the writer after renaming such a chat, so the command line can resume it. Looking up slash commands, sending a message or renaming on an older host can still activate the agent.
- Hold a folder, tap **Link workspace** and choose a workspace. Only new chats go into the folder. Chats already filed or moved out by hand stay where they are. Each workspace links to one folder. Changing the link or choosing **Don’t file automatically** leaves the folder’s existing chats in place.
- Hold a folder, tap **File by title prefix** and enter the first characters of a title, for example the label a plugin adds to its chats. Existing and new unfiled chats move into the folder once their titles match. Matching is case-sensitive. Renaming a filed chat does not move it again. Save a blank prefix to turn the rule off and keep the chats already in the folder. Collapsed folders show the unread count and indicators for running chats and requests awaiting confirmation.
- With Codex selected, hold a saved chat that is no longer open on the host and confirm **Archive**. Codex keeps the record in its archive. On older hosts you can still copy the session ID.
- When you restore the desktop window from the tray or taskbar, a sleeping agent chat on screen refreshes its history, including messages from your other devices. This does not wake the agent or send a message.

## Swipe-left shortcuts and chat side panel

<!-- nav: commonSettings,hubSettingsInterface,hubQuickPanel -->
`Settings › Interface › Swipe-left shortcuts`

Swipe right to left over a chat to slide in **Shortcuts** (horizontally scrollable code blocks and tables still scroll first; disabled when the drawer is pinned on wide screens). You can turn off **Open with a left swipe** and pick or reorder bottom entries under **What it lists** (**Plugins**, **Local engine** and **Settings** by default). You can also add **Files**, **Skills** and **Connectors & MCP**. In a DSH chat, **Files** opens its workspace.

With a chat open, the panel shows **Info** and **Plugins** tabs, with terminal and full chat details at the top right:

- **Basics**: full title (tap to rename), time, steps, changed files, output speed (tokens/sec), context use and tokens spent — each number jumps to its tab in chat details. The cache bar under **Context** shows the share of input tokens served from cache. On the Trajectory tab of **Chat details**, finished turns start collapsed with their start time; tap a turn card to jump straight back to that turn in chat, or tap the right-hand arrow to expand its steps. Tap **Go to turn**, enter a turn number such as 96 and confirm to jump to its prompt. Earlier history loads as needed. Tap the down arrow in chat to return to the latest message. When the loaded turns span multiple days, use the calendar to jump to the first loaded prompt on a day. To reach older dates, load earlier turns at the bottom of the tab. Tap the magnifying glass to search the loaded questions and replies. Use the calendar on the search page to filter by local date, including both the start and end days. Tap a match to jump to that message and expand a folded reply. The bottom of the turn timeline also shows tokens per second when the host reports the output count and generation time.
- In **Trajectory**, tap **Your questions** to filter individual prompts by date or keyword, including follow-ups in the same turn. Tap one to jump back to it. Load earlier turns if needed.
- Use **Browser** at the top right of the panel to open an HTTP or HTTPS address. The agent does not receive the address or page contents.
- In a connected external agent chat, open Files in the side panel or All features to browse the working folder, search names, preview, share or save files. This requires a host with file browsing support. The browser is read-only and omits hidden files and common key files. File cards read from this host. Tap a folder link in a reply to browse it there. Switching hosts or chats clears the previous preview. Reopen Files in the new chat.
- Open Chat details in All features to review loaded turns and tool timings. When an agent edits files, the Changes tab lists the edits. Open Output files to find workspace documents mentioned in loaded replies.
- Open a model request in **Trajectory** to see when output began. The first token can be reasoning or a tool call. If the answer text starts later, its time appears separately. The chunk count and the time from first to last chunk cover the final attempt as recorded by the host. Chunks can contain multiple tokens.
- In **Info**, tap **Agent presets** to choose a preset for a new chat. Your original chat, its draft and the default preset stay unchanged.
- In the swipe-left shortcut settings, add **Automations** alongside **Plugins** to open the task list even when no task is scheduled.
- Quick controls: workspace, **Runs on** (choose whether this chat runs commands and reads/writes files on this host or a chosen folder on an SSH host), model, thinking depth, permissions, plan mode, agent preset, host and DSH version; model, thinking depth, permissions and plan mode can be changed right here.
- GitHub PR tracking: when the workspace is a GitHub repo and its branch has a pull request, a **PR** row shows state (open/draft/closed/merged) and CI status dot. Tap for failed checks (with the rest folded up to 100), review/merge status and Open on GitHub; closed or merged PRs show only while the branch's current commit is in them. Public repos need no sign-in (60 req/hr, 5-minute refresh); private repos can sign in to GitHub (`repo` scope, token kept on device, refreshes every minute and after each turn).
- Open **Usage** or **Context** in chat details and tap **Set token prices**. Enter prices per million tokens for uncached input, cache hits and output in CNY or USD. The device stores rates separately for each host, provider and model. They apply to past usage too. Totals are omitted for mixed models or incomplete history. Check your provider’s bill for extras such as search.
- Status cards: **Progress** (goal and open to-dos), **Background jobs** (running first; tap for output) and **Subagents** appear when present; tap a card title to open chat details.
- Open a subagent that accepts follow-up messages to change its model. This leaves the parent chat and the default model for new chats unchanged. One-shot subagents are read-only. On older hosts you may need to return to the parent chat.
- **Plugins**: holds all plugin panels (switch along the top when there are several), with your shortcut entries at the bottom. Plugin status messages share one line above the composer. Tap the counter (such as `1/3`) to see the next one.

## Hardware keyboard

Focus the chat composer before using shortcuts:

- By default, Enter adds a line break and Ctrl+Enter or ⌘+Enter (including keypad Enter) sends. Enable the switch below to send with Enter and use Shift+Enter for a line break:

<!-- nav: commonSettings,hubSettingsInterface,hubHardwareEnterSends -->
`Settings › Interface › Send with hardware Enter`

- Sending requires a connected host and text or attachments, and pauses during voice input or IME composition.
- While the AI is replying, press Esc twice within half a second to stop the turn (holding Esc doesn't count; one press stays in the composer).
- With the `@` picker open, ↑ / ↓ select, Enter or Tab inserts, and Tab opens a selected folder. Shift plus an arrow key still adjusts the draft selection. Esc closes the picker first. Press Esc twice afterwards to stop a reply.
