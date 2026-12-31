# Tavern

The Tavern is the app's role-play space: import SillyTavern character cards and chat or follow interactive stories. Cards, chats and settings live only on this phone, calling your chosen model endpoint directly — built-in **DeepSeek** or any custom OpenAI-compatible **Channel** — with no local runtime or remote host required.

If you have no DeepSeek API key set but already configured an OpenAI-compatible provider on the on-device engine, the Tavern imports and switches to it automatically so you don't set it up twice (remote hosts' providers are not imported automatically).

## Getting in

<!-- nav: chatChats,modeKeyTooltip,tavernTitle -->
`Chats › Switch mode › Tavern`

Tap **Switch mode** at the top of the chat list and pick **Tavern** under **Mode**; Back returns to Work. Set **Open on launch** to Tavern to open directly into it; choosing **Chat with characters** on first launch skips runtime installation and sets this automatically.

## Importing

<!-- nav: tavernTitle,tavernImport -->
`Tavern › Import`

**From a file** auto-detects character cards (PNG, JSON, CHARX), lorebooks, presets, regex, quick replies, gameplay packs (`.dshpack`) and SillyTavern chats (`.jsonl`); **From a link** accepts card-site pages or direct card links. Non-card files open an import report; ST theme import lives under **Display** in **Tavern settings**.

To import a Markdown character sheet or start a draft from it, choose a UTF-8 `.md` or `.markdown` file. The first heading beginning with `# ` becomes the character name. If there is no such heading, the file name supplies the name. The full text becomes the description, leaving the greeting blank.

### Bringing a chat over from DeepSeek

<!-- nav: tavernTitle,tavernImport,tavernImportFromDeepSeek -->
`Tavern › Import › Bring over from DeepSeek`

Long chats from DeepSeek's own app can continue here: export your history ZIP in DeepSeek settings, then share it to dsh-Go or pick it via **Bring over from DeepSeek**. The list sorts by length with the longest ticked; each chat becomes a shelf character keeping edit/regenerate branches (withdrawn or unfinished replies stay visible but aren't sent). Importing the same chat again opens it without duplicating.

Continuing uses your configured tavern model and key (billed by API), requests a larger context (at least 64K) and longer reply limit, and keeps the first two valid messages (up to 4,000 characters each) in the character description so early context isn't lost.

## Shelf, chats and the character page

- **Shelf**: recent chats at the top (tap **Continue**), followed by the character grid with search, tag filters and sorting.
- **Chats**: every conversation newest first, with **New group chat** at the top (requires at least two characters); long-press a chat to delete.
- Character page tabs: **Chats** (swipe **Greeting**s, tap **Start** or **Continue where you left off**), **Card** (portrait and definition) and **Setup** (lorebooks, Live2D model and import report). **Edit character** preserves uneditable card fields and leaves existing chats untouched.

<!-- nav: tavernCharacterTabSetup,tavernReport -->
`Setup › Import check`

If a regex or script from an imported card has no effect, open **Setup** on the character page and tap **Import check**. The report shows which features run and which are only preserved. Tap **Check again** after editing the card.

## Library

<!-- nav: tavernTitle,tavernSectionLibrary,tavernLorebooks -->
`Tavern › Library › Lorebooks`

The **Library** organizes story assets and extensions:

- **Lorebooks**, **Presets** and **Regex**: import, edit and run match/replacement tests; global lorebooks apply everywhere while card lorebooks travel with their card. Search a lorebook by entry name, primary or secondary keyword, or a fragment of its text.
- **Default persona** and **Quick replies**: long-press to set default or delete.
- **Gameplay packs**: import `.dshpack` bundles (saved only on import; enable globally, per character or per chat to take effect).
- **Script library**: import SillyTavern helper script JSON files; enabled scripts run in order inside the full-page canvas.
- **Drafts**: start from a character page or file to revise a card with AI before applying changes to the live card.

## Starting a chat

Story and stage sit on top; the composer sits below. Long-press Send for **Send as narration** or **Send without a reply**; use **Write it for me** or **Continue writing** beside the composer, and **Quick replies** or **Roll dice** above it (dice results land in the box for review before sending).

## Replies, branches and message actions

Long-press a message and choose **Select text**. Press and hold a word, then drag the handles to select a sentence. If the system or an installed app offers translation, choose it from the selection menu. To listen to a character’s reply, long-press it and choose **Read aloud**. Choose **Stop reading** in the same menu to stop playback. For voices that support pausing, choose **Pause reading after the current segment**, then **Resume reading** when you’re ready.

Press and hold a character’s reply and choose **Edit reasoning** to change or clear the reasoning for the current alternative. Its message and the other alternatives stay as they were. With an empty composer you can also ask the character to continue.

Swipe any character reply left or right for **Previous reply** / **Next reply**; swiping past the last triggers **Regenerate**. Long-press a message to **Copy**, **Edit**, **Branch from here**, **Regenerate**, **Continue writing**, **Bookmark**, **Hide from the model**, **Delete just this one**, **Delete this and everything after** or **See what was sent**. Branch switches show an undo banner; **Branches** maps all forks so you can switch, rename or delete unused ones.

If the character forgets earlier messages, open **See what was sent** and compare the chat history with the previous turn. If this turn has no history, check your preset and context budget, then look for parts omitted when the cache window changed. **Cache** compares the start of the two requests locally. For actual cache hits, see **Usage the model reported**.

## Stage

<!-- nav: tavernTitle,tavernStage -->
`Tavern › Stage`

Tap **Stage** at the top right of a chat to open four tabs:

- **This chat**: model, **Thinking**, persona, preset, lorebooks, layout and background picture; plus **Bookmarks**, **Branches**, **Search this chat**, **Export chat** and **Export as a storybook** (EPUB, TXT or long image).
- **State**: view or edit card state at the current message (turn changes are marked and roll back with branches); older cards list raw variables.
- Enable **Director runs on its own** to get regular reply suggestions from the **Director**. **The director's notes** stay hidden by default. Turning off automatic runs also stops their previous beat from influencing replies. You can still tap **Ask the director now**. For suggestions alone, turn off **Use the next beat in replies**. This keeps both manual and automatic beats out of this chat's prompt. **Background log** keeps up to 100 state and director runs.
- Open **This turn** to see what the model received and which parts were left out. Tap **Over the context budget** to adjust the active preset’s **Context limit**. If you use the defaults, this opens Tavern settings. Changes apply to future requests. The original messages and branches stay intact.

## Group chats

**New group chat** lets you pick **Who's in it** in order: the first character hosts shared state, director and secrets (even if removed from the speaker list). Tap **Let them go on** to keep the scene moving, and edit roster or order in **Group settings**.

## Layout and tavern settings

In the full-page canvas, search hits and bookmarks take you to the message below the header. While reading earlier messages, use **Back to bottom** to return to the latest reply.

Override per chat under **This chat** on the **Stage**, or set defaults in **Tavern settings**:

<!-- nav: tavernTitle,tavernSectionMe,tavernSettings -->
`Tavern › Me › Tavern settings`

- **Model & connection**: choose **Channel** (built-in **DeepSeek**, or **Add a channel** for any OpenAI-compatible Base URL, key and model), main model (**Flash** or **V4 Pro** on DeepSeek), **Thinking**, **Helper model** (for side characters/director), and **DeepSeek API key** when on DeepSeek (shared with Settings).
  The Tavern uses the OpenAI-compatible `/chat/completions` endpoint. When adding a channel, **Copy from the app's channels** fills in the address, model and available custom headers. Keys from a remote host stay on that host. Check the address, key and headers before saving.
  Choose an API that supports role-play. Signing in to a coding subscription does not grant the Tavern access. For example, [OpenCode Go](https://opencode.ai/docs/console/go/#where-can-i-use-it) is designed for coding agents and expects a stable ID per conversation. The Tavern does not generate that ID. Avoid sharing a fixed `x-opencode-session` across conversations.
  For Google Gemini, enter `https://generativelanguage.googleapis.com/v1beta` as the Base URL. The app adds `/openai` for both model lists and chat. Direct requests to OpenAI send the reply limit as `max_completion_tokens`.
  Set **Thinking effort** in the compatible channel editor, **Tavern settings** or **This chat** under **Stage**. **Automatic** keeps the preset and provider defaults. If the model supports it, choose **Low**, **Medium** or **High**. The choice applies to every chat using that channel from the next generation onward. An explicit effort in the preset takes priority. DeepSeek channels keep their **Thinking** switch.
- **Generation**: set the default preset's **Context limit**, **Reply limit**, **Temperature** and **Per-turn cost reminder** (card-bundled presets take precedence).
- **Tools**: toggle **Let characters roll dice** and **Let characters keep notes** (**Keeping notes**: **Ask me first** or **Automatically**; active only on DeepSeek with thinking off, and cards can override).
- **Display**: **Layout** (**Bubbles**, **Novel**, **Visual novel**), **Text size**, **Colours**, **Use the card's own look**, **Import an ST theme**, plus HTML panel and whole-story canvas switches.
- **Safety**: **No card scripts in those pages** and **Keep those pages offline** (both off by default).
- **Data**: **Back up the whole tavern**, **Restore from a backup**, **Usage** and **Storage**. You can also manage the space used by saved prompts.
- **You**: **Default persona** and **Quick replies**. **Open on launch** sits at the bottom of **Me**.

## Backup and data

Cards, chats, lorebooks, presets, personas, settings and Live2D models live only on this phone. Before switching phones, resetting or uninstalling, use **Back up the whole tavern** (ZIP) under **Data** so you can **Restore from a backup**. **Storage** breaks down space by category, and **Usage** tracks tokens and cache hits per chat.

If the shelf freezes, search for “Manage card storage” in the main settings or go to Settings → [Diagnostics](dshgo://open/diagnostics) → Tavern → **Manage card storage**. The shelf error page has a shortcut too. Back up the whole tavern here, then find the problem card by size. Confirming deletion also removes that character’s chats.

If a card file is missing or unreadable, deletion stops. Choose **Restore from a backup** on this page to recover the tavern. Check the backup before confirming. It replaces the entire tavern, including other characters and chats. HarmonyOS can open whole-tavern backups larger than 200 MiB.

Long chats can accumulate large prompts. **Data** offers two independent options.

- **Clear old prompt details** asks for confirmation, keeps each chat’s last two successful prompts, removes older prompt bodies and compacts the database. It shows how many snapshots were cleared and how much space was freed. Messages, branches and usage totals remain. You can no longer inspect the cleared prompt bodies.
- **Clear new prompt details automatically** is off by default. Once enabled, it keeps the last two successful prompts per chat going forward. Clear older records separately. Switch it off to stop automatic cleanup.

## Things to know

- The Tavern calls your chosen model endpoint directly (DeepSeek or a custom OpenAI-compatible channel), bypassing the local engine and remote hosts.
- The Tavern does not review card or model content; card HTML and scripts run inside messages unless restricted under **Safety**.
- Deleting a character permanently deletes all of its chats after confirmation.
- Longer contexts spend more tokens per turn; set a **Per-turn cost reminder** under **Generation** if needed.
