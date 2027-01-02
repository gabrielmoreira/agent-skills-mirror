# Changelog

Every release of Open Artifacts: the `@openartifactsai/*` libraries, `@openartifactsai/cli`, `dsh-open-artifacts`,
`pi-open-artifacts`, `omp-open-artifacts` and the agent plugins. Up to 0.22.0 the project was called Open Artifact and
they were `@open-artifact/*`, `@open-artifact/cli`, `dsh-open-artifact`, `pi-open-artifact` and `omp-open-artifact`;
the entries before 0.23.0 keep those names. Since 0.9.0 they all share one version; before that `dsh-open-artifact` had its own (noted per release).

Each entry is written from the commits since the previous tag (`node scripts/changelog.mjs` lists them); see
[Releasing](README.md#releasing).

## [0.43.5] - 2027-01-01

Desktop can update its runtime independently, and pages can send articles with animated SVGs to WeChat.

### Added

- Preview what WeChat may remove, export an article with its pictures, and check the saved draft for missing pictures or animations.
- Custom types can link to headings in embedded docs, report section lengths and validate record fields before saving.

### Changed

- Desktop downloads only the parts that changed when a smaller update is available. Built-in types now carry the release version separately from their file format version.

### Fixed

- Rename accepts typing again in Docs tab menus and Whiteboard page menus.
- Template quickstarts list the base type’s check and snapshot commands.
- Sites sharing a process now each log refused sign-ins independently.

### Integrators

- Embedded docs report missing tabs and can hide Ask Agent. Custom pages can track navigation in the URL, handle watch errors and check agent availability.

## [0.43.4] - 2026-12-31

Docs can fill in publishing forms and open to a specific tab inside a custom page.

### Added

- Send forms use document properties and Markdown front matter to suggest tags, summaries and source links. URL fields flag invalid links before upload.
- Custom types can embed a doc with a writing toolbar and select a tab. Docs show word counts for the current tab and the whole document.

### Fixed

- Retrying a send to WeChat or a blog reuses media uploaded to that destination in the past week.
- Sheets exports formulas that exceed Excel's limits as values and returns `#VALUE!` for criteria longer than 255 characters.

### Integrators

- Local owner pages with the `artifacts` capability can use `artifacts.info` and `artifacts.watch` to read document tabs, revisions and word counts. Embedded docs report the active tab and save state.

## [0.43.3] - 2026-12-31

Shared snapshot links can expire automatically. This patch also fixes trackpad zoom, PostgreSQL queries, Excel exports and unnecessary Orca wake-ups.

### Added

- On services that support expiration, choose how long a snapshot link lasts in Share or with `open-artifacts share --expires 7d`. Updating the snapshot keeps the original deadline.

### Fixed

- Pinching over menus, side panels or a film in the editor no longer zooms the whole page.
- Data and Sheets recognize PostgreSQL operators such as `#>>`, so parameters and syntax highlighting keep working after them.
- Sheets preserves line breaks, tabs and control characters in default values and names when exporting to Excel.
- Orca skips waking an agent that already collected its pending messages.
- Sharing a folder continues when a link in it has expired.

## [0.43.2] - 2026-12-31

Docs adds custom colors and quicker formatting, Whiteboard turns on single-key shortcuts by default, and pinching over comments keeps the controls at their usual size.

### Added

- Docs: choose Quote, clear formatting or pick a custom text or fill color from the toolbar above a selection.

### Changed

- Whiteboard: single-key tool shortcuts are on by default. The browser remembers your previous choice. The comment shortcut works either way.

### Fixed

- Pinching over comments in Design, Whiteboard, Slides, Sheets, Docs and Motion now follows the surrounding view’s zoom behavior.
- Docs checks contrast against the text color a table cell will have after a fill change.

## [0.43.1] - 2026-12-31

Keep editing documents offline, show live views of other artifacts and send posts to your own blog.

### Added

- Docs and Pages can display content from other artifacts. Pages can show just the part you choose.
- Send a document with pictures and videos to a Micropub site. Posts start as drafts and subsequent sends update the same post.
- Whiteboard has a menu for choosing a sticker pack.
- Administrators of single-domain sites can enable Pages with `OA_SAME_SITE_PAGES=true`. This lets members run code on the app’s domain. Review the hosting guide before enabling it.

### Changed

- Agents read shorter initial instructions and load details by topic.
- Pages preserve your place during updates and print more faithfully.

### Fixed

- Desktop regression tests cover both successful offline saves and a full browser store. This release includes the changes from the unpublished 0.43.0 build.
- Sites detect edits made while running an older version after a rollback. Open artifacts pick up file changes even when the system misses a notification.
- Slides keeps text sizes stable beside wider elements. Whiteboard keeps stickers on their original page.
- Motion follows the selected item when the film changes during navigation.

### Integrators

- Use `findDaemon` in the harness kit to distinguish an unresponsive daemon from a missing one. Status reports `answering: false` for an unresponsive process. Stop, restart and ensure operations report `daemon_failed` in that case.

## [0.42.0] - 2026-12-30

Select several artifacts at once, share a page on your local network and keep your library signed in on a device you trust.

### Added

- Expand folders in the library list and select multiple artifacts together. The New menu holds types and templates so your work appears first.
- Download a video from its menu in Docs.
- Set daily limits for each API key source across artifacts, including media.

### Changed

- Open Artifacts uses the system key store where available. Template updates that introduce a new address, command or script wait for approval.
- Agents start with shorter instructions and can request help for individual actions. An explicit Open Artifacts command always creates an artifact.
- Desktop can download a newer update while an earlier one waits for restart.

### Fixed

- Slides preserves dark PowerPoint themes and keeps a word’s color from spreading to the whole text box.
- Docs recovers from interrupted Chrome exports on macOS. Motion improves editing, playback and export.

### Integrators

- Harness profiles can request compact tool definitions with `leanTools`. The kit supports on-demand loading. Tools accept arguments inside `args` or alongside `action`.

## [0.41.0] - 2026-12-30

Docs now speaks Brazilian Portuguese, and imported PowerPoint slides keep more of their original formatting.

### Added

- Docs opens in Brazilian Portuguese when you choose Portuguese in Settings or use a Portuguese browser or app. Thanks to Gustavo Sacchi (#229).

### Changed

- Docs finds accented entries in the slash and @ menus even when you omit accents. Try `/titulo` or `@amanha`.
- Design improves canvas editing and exports. Prototype view hides the artboard title and controls so you can see the screen on its own.
- Whiteboard improves drawing and editing and updates the emoji stickers.

### Fixed

- Slides preserves text placement, font weight, shapes and titles more accurately when importing PowerPoint files.
- Whiteboard shows comments only on the page where you left them.
- Design System resumes saving automatically when the server comes back online.
- Desktop and other Electron hosts keep a local copy after publishing (#230).

### Integrators

- Whiteboard page links accept 12 lowercase hexadecimal digits after `#page-`, including IDs that start with a digit.
- The Shell accepts an optional `tall` object on `embed_size` messages with a numeric height. It describes the aspect ratio (`shape`), side margins (`across`) and available vertical space (`room`). Existing height-only messages still work.

## [0.40.5] - 2026-12-29

Pages open faster in large libraries, thumbnails stay in place, and owners can read agent replies on the site.

### Changed

- Desktop and DSH wait for visible content and a minute without edits before capturing a thumbnail. It stays until you replace it. Shared links still preview the shared version.

### Fixed

- Opening an artifact no longer waits for the daemon to finish listing a large library.
- The Ask pane on a site now shows owners the answers to questions they asked there, even after a reload or in another browser ([#228](https://github.com/openartifactsai/open-artifacts/issues/228)).

### Integrators

- Sites that advertise `features.replies` receive `reply` and `repliedAt` in `link.requests`. Catalog migration 23 stores up to 50 settled requests per artifact for seven days. Only the owner can read the conversation.

## [0.40.4] - 2026-12-29

Open pages resume saving after a service restart, large documents sync in smaller requests, and Docs tables can show trends and key figures.

### Added

- Docs table cells can display sparklines and large numbers. Hover over a drawing to see what a mark represents, select it to comment or react, and click a label to edit it in place.

### Changed

- Docs tables fill the text width by default. Drag an interior divider to resize the two adjacent columns.
- Docs splits large saves across requests and cleans up unused data.

### Fixed

- Pages reconnect after a service restart, including Desktop tabs with unsaved edits. Apps starting together share one daemon.
- All comments opens threads even after the item they refer to has been deleted.
- Docs charts leave room for Chinese, Japanese and Korean legend text, use round tick values on automatic linear axes and keep labels clear of bubbles.
- On Windows, Antigravity can wake an idle conversation or start a new one from an artifact page.

### Integrators

- Embedded views keep the last early `goto` request until the editor is ready. Apps can restore a saved position in `onReady`.
- Agents with their own tools can request the short skill with `form: "entry"`. Set `OPEN_ARTIFACTS_PLUGIN=off` to disable the bundled plugin for one session in supported apps.

## [0.40.3] - 2026-12-28

Orca agents are woken in chats and in every workspace, an app that carries Open Artifacts can show it in its own language and pack only the types it offers, and agents read Sheets formulas right in every locale.

### Added

- Apps: the pages an app shows speak the app’s language. The toolbar, the editors and the library follow it, over your setting and your browser’s. `?lang=` on an artifact’s address now changes the toolbar as well as the editor. See [docs/library.md](docs/library.md).
- Apps: `open-artifacts runtime pack <folder> --types docs,slides` makes a runtime with only those built-in types and the ones they use, for an app’s package. With Docs alone it is 34 MB, 12 MB compressed. See [docs/integrating/runtime.md](docs/integrating/runtime.md#only-the-types-you-offer).

### Changed

- The package is smaller: each page file is kept once, so it goes from 134 MB (48 MB compressed) to 114 MB (39 MB).
- Orca: the background service alone wakes agents, in terminals and in chats, and the plugin no longer asks to type into terminals. Update Open Artifacts and the Orca plugin together: with an older Open Artifacts the plugin leaves messages waiting, wakes nobody, and its panel says to update.
- Old copies of Open Artifacts are removed also when they came from an app that bundles it. The shared home keeps the newest three, an app’s own home the one that runs and newer ones; the running and the pinned version always stay.

### Fixed

- Orca: an idle agent in one of Orca’s chats is woken when you comment, and on a Remote Orca Server its pages open in Orca ([#225](https://github.com/openartifactsai/open-artifacts/issues/225), thanks [@NoxsMedia](https://github.com/NoxsMedia)).
- Orca: agents in workspaces that are not in front are woken, messages that waited when the plugin connected are no longer lost while the page said they were delivered, and a workspace with only a chat is no longer skipped.
- Desktop: zooming the Library no longer puts an artifact over the sidebar and the tab bar, or leaves a gap; the macOS window buttons keep their room at every zoom ([#226](https://github.com/openartifactsai/open-artifacts/issues/226), thanks [@zheng-shugan](https://github.com/zheng-shugan)).
- Sheets: in a workbook whose locale is not US English, your agent reads formulas as they are. Named ranges, and ranges whose first or last row was deleted, read as `#REF!`, and so did the words of a sync conflict.
- A page left open recovers by itself after the background service restarted, and keeps and sends what was not saved.

### Integrators

- Language: `embedArtifact` and `embedLibrary` take `language` and have `setLanguage`; `withLanguage(url, language)` puts it on an address your view loads by itself. It travels as `host_hello.language` (feature `embed.language`). See [docs/spec/embed.md](docs/spec/embed.md).
- A top-level view ends with the daemon connection it was opened on. The kit now says so (`view_ended`, `onViewEnded`) once it is connected again: ask for a new view with `harness.view(url)`.
- An artifact’s report has `typeTitle` and `template`; `templateNameIn(template, language)` picks the template’s name.
- The `summary` of a wake is the person’s own words, else the button they pressed, else the artifact’s title. It no longer begins with `Comment on "<title>": ` and never holds text written for the agent. See [docs/integrating/wake.md](docs/integrating/wake.md).
- The skill, the tools and their answers name only the built-in types you offer (`host.types.builtins`). `library: 'cards'` now changes what the agent is told: it names an artifact by its title and gives no page address.
- `runtime pack` has `packRuntime` in the kit. A runtime with only some types does not start in the home agent apps share. Page files that several editors have are now in `vendor/type-server/shared`, listed by `files.json`. See [docs/integrating/runtime.md](docs/integrating/runtime.md).
- Harness API feature `session.orca`: `session.attach` takes `orca` and answers `waiting`, and `session.wake` wakes a session when the person asks. See [docs/spec/harness-api.md](docs/spec/harness-api.md#sessions-in-orca).

## [0.40.2] - 2026-12-28

Fixes a jump in docs that 0.40.1 brought in, and an agent asked to send a doc somewhere looks at your connected targets first.

### Changed

- Ask your agent to send a doc to WeChat Official Account drafts, Feishu or Google Docs, and it checks the targets set up on your computer before it tries anything else. Reading a local doc now lists those that take it, with whether each is ready and whether the agent may send there; nothing is exported and no program runs. A local page link can be read too. See [docs/send.md](docs/send.md).
- Agents credit an official template with a link to its page on [open-artifacts.ai](https://open-artifacts.ai/templates/) instead of its folder on GitHub. Other templates keep the link to their repository or homepage.

### Fixed

- Docs: a scrollbar showing or going on the window no longer counts as the screen changing width. In 0.40.1, where a scrollbar takes up room (Windows, Linux, or a Mac set to always show scroll bars), a doc could jump back to the words read before and undo a scroll made in the same second.

## [0.40.1] - 2026-12-27

Official templates stay up to date by themselves, an agent can turn a caption file into clean text and measure how much of a recording a write-up kept, and fixes for carets in shared editing, the first look at Templates and docs on foldable phones.

### Added

- `read-captions`, in every type kept as files: reads srt, vtt, json3 and timed-text caption files, drops the repeats of rolling captions and writes a source with a heading for each chapter and a time on every line. With a video's metadata it names the one caption track to download, counts the words of each chapter and says where a sponsor may speak. See [docs/agent-guide.md](docs/agent-guide.md#captions-and-transcripts-read-captions).
- Docs: `coverage` says how much of a recording an edited transcript kept, as a whole and by chapter, and flags chapters that are too short or still open. See [docs/types/docs.md](docs/types/docs.md).
- Both are Artifact calls and `open-artifacts` commands. They read files of your computer, so a hosted site refuses them.

### Changed

- Templates from the official marketplace are brought to their newest version before each use, and the agent says so. One that asks for another capability or site, or whose files you changed, is left as it is, with the reason and where to update it. Third-party templates change only when you update them. See [docs/templates.md](docs/templates.md).
- The official list of templates is read again once it is an hour old (it was a day): when you open or come back to the home page or Templates, and before an agent uses one.
- A template’s card says the version you have and the newer one there is. In a start form the newer one is a link: it updates an official template in place and keeps what you typed.
- An update’s preview says when it replaces changes you made on this computer.

### Fixed

- Shared editing: your caret, selection or pointer could be lost while your page reported what was on screen, so others saw it in the wrong place, or not at all, until you moved it again. Every type but Dashboards had this.
- Templates: the official ones are listed on a computer that has never read them, even while GitHub limits its API ([#224](https://github.com/openartifactsai/open-artifacts/issues/224), thanks [@thinkingjimmy](https://github.com/thinkingjimmy)).
- Docs: unfolding, folding or turning a phone keeps you on the words you were reading, and choosing a heading in the outline after unfolding now goes there in Safari ([#220](https://github.com/openartifactsai/open-artifacts/issues/220), thanks [@julee](https://github.com/julee)).
- `open --browser` opens nothing with `OPEN_ARTIFACTS_BROWSER=none` or where there is no screen, and gives the link instead.

## [0.40.0] - 2026-12-27

Docs can hold formulas inside a sentence, and diagrams, formulas, tables and Markdown written in code blocks look the same in Word, PDF, HTML and WeChat as on the page. How you work on a published artifact is now in the menu under its title.

### Added

- Docs: formulas in a sentence, a list, a heading or a table cell. Type LaTeX between dollar signs, or pick **Inline formula** in the slash menu. Prices, names in code and the dollar signs a doc already has stay as they are. Agents write `$…$` in Markdown. See [docs/types/docs.md](docs/types/docs.md) ([#223](https://github.com/openartifactsai/open-artifacts/issues/223), thanks [@YIDAISZ](https://github.com/YIDAISZ)).
- Docs: Mermaid, LaTeX, CSV and Markdown code blocks are drawn in Word, PDF and HTML exports, in articles for WeChat and in **Copy HTML**. They went there as their source. Diagrams and formulas need Chrome on the computer that makes the file; without it they stay as source, and the notes say how many.
- Docs: a label in a diagram, or words in a drawn block, can be commented on. A diagram can be copied as a picture or saved as PNG from the block’s menu.
- Local copies: **Open on this computer** in the title’s menu on the site’s page, when you opened it by its link and it does not know your computer. It opens the artifact there in a new tab, which asks before it switches to a local copy. It needs Open Artifacts 0.39 or later running on that computer. See [docs/sharing.md](docs/sharing.md#a-local-copy-on-your-computer).

### Changed

- Local copies: what the mark beside the title said and did is in the menu under the title: **Local copy** or **Live editing** and how it stands, **Sync now**, the switch between the two, and the site’s page. Beside the title only live work shows, as an icon. **Sync now** leaves the menu open and shows how it goes. A local copy that waits for you (a conflict, a sign-in or a sync that failed) says so once in a message with the step to take.
- Docs: a code block that shows a drawing starts with its source closed. **Source** opens it, **Copy code** copies it either way, and the dots at its left have the block’s menu and drag it. When the source can’t be drawn, the last drawing stays and **Revert** brings back what it was made from.
- Docs: long lines of code wrap. **Disable word wrap** keeps them whole for your own view.
- Start form: the box for your material is larger and takes an address, text or files, dropped, pasted or picked. Pasted text over 20,000 characters is added as a file, whole; it was cut before. The prompt lists the options first and the material last.
- The title’s menu scrolls when it is taller than the window.

### Integrators

- `types.thirdParty: 'scriptless'` looks only at a template’s starter files for the types your app offers. A template on Motion or Page without starter files is offered now, and one whose page starter has a script is offered for its other types by an app that leaves Page out ([#218](https://github.com/openartifactsai/open-artifacts/issues/218), thanks [@thinkingjimmy](https://github.com/thinkingjimmy)). See [docs/integrating/host-app.md](docs/integrating/host-app.md#templates-without-code).
- The prompt of a template’s start form puts what a `source` or `files` input was given last, in a tag named by the input that carries its label, each file as `<file>`. See [docs/custom-types.md](docs/custom-types.md).

## [0.39.0] - 2026-12-27

An artifact you published says whether you are editing it live or in a local copy and switches between the two in one press, your agent can put a doc in your WeChat drafts by itself, and wide Mermaid diagrams can be read, zoomed and moved.

### Added

- Local copies: beside the title, **Local copy** or **Live editing** says how you are working on a published artifact, at the same place on your computer’s page and on the site’s. Its menu switches between the two; both ways wait until the page has saved, and coming back from the site brings the newest version and opens it at the same place. **Sync** is a button of its own that stands out when there is something to send or bring, and becomes **Settle** or **Sign in** when that is the next step. The library and the tabs of Open Artifacts Desktop mark what is live. The site has to be updated for its page to show this. See [docs/sharing.md](docs/sharing.md#a-local-copy-on-your-computer).
- Docs: ask your agent to put a doc in your WeChat drafts, with its cover, author, summary and comment settings. It may do so whatever the agent permissions are, once you set the account up; publishing stays yours. **Only followers can comment** is a new setting. See [docs/send.md](docs/send.md#ask-your-agent-to-send-it).
- Docs: **Let agents send here** lets agents send to one target, such as Feishu, Google Docs or a program of yours, without allowing them to share. It is off until you turn it on.
- Docs: **View larger** on a Mermaid diagram opens it over the page to zoom and move, also in Viewing and on a phone ([#223](https://github.com/openartifactsai/open-artifacts/issues/223), thanks [@YIDAISZ](https://github.com/YIDAISZ)).
- Templates: a card says which types the template makes, its license when that is not MIT, and its installs. Its details list version, license, author, source and what the start form asks, and **Copy prompt** is on the card, in the quick look, in the details and beside **Start**. See [docs/library.md](docs/library.md).

### Changed

- Docs: a wide Mermaid diagram reaches into the right margin, and scrolls sideways where its words would otherwise be too small to read.
- Docs on a phone: the toolbar for selected words is a strip above the keyboard with **Comment** always in reach, clear of the system’s own menu. On a tablet it floats further from the words ([#222](https://github.com/openartifactsai/open-artifacts/issues/222), thanks [@julee](https://github.com/julee)).
- Start form: **Make it as** starts on Auto, so the agent chooses what to make a template as unless you pick. Agents ask only for what a template requires, and settle the rest from your material.

### Fixed

- Comments: marks you draw while a comment is being sent stay. They were cleared with the comment’s own marks.
- Comments: a Claude Code session that used an artifact in the last 24 hours can be picked under **Send to**, also when another session owns the artifact.
- Sites: a page left open for more than 12 hours says that it no longer gets updates and offers **Reload**. It kept asking the site and said nothing.
- Sites: **Only live** goes from a doc’s or a sheet’s menu once its site was updated.
- Docs on a phone: a new comment opens above the keyboard, not behind it.
- Desktop: with **Update all** on the Agent plugins page, each row says it is updated as soon as it is.

### Integrators

- `GET /api/open-artifacts.harnesses`: an entry of `recent` can have `running`, a session in a turn that used an artifact in the last 24 hours and whose app’s hook takes the messages as the turn ends. `recent` now also has every session that is `waiting` or `running`, of an app without a `nudge` too, and `artifacts.assign` takes them without running a nudge. See [docs/spec/harness-api.md](docs/spec/harness-api.md).
- `open-artifacts send targets set <name> --agent-may-send on` lets agents send to a program of yours. See [docs/integrating/send-program.md](docs/integrating/send-program.md).

## [0.38.1] - 2026-12-27

Reading a doc in Viewing keeps its outline and your place, also on a phone, and your agent can answer and close a comment you ask it about in the conversation.

### Changed

- Comments: ask your agent in the conversation to check or handle your comments and it can reply to and resolve them, also those you did not send to it from the page. See [docs/agent-guide.md](docs/agent-guide.md).
- Docs: paragraphs no longer balance their last lines, in the editor and in exported pages. Safari shortened every line for it, which left up to a fifth of a phone’s width empty.

### Fixed

- Docs: in Viewing, the headings under a tab and the lines at the page’s edge are listed, mark the one being read and go to the one you press ([#220](https://github.com/openartifactsai/open-artifacts/issues/220), thanks [@julee](https://github.com/julee)).
- Docs: a tab first opened in Viewing follows what is written to it, and turning Viewing on or off stays on the paragraph you are reading.
- Docs: links to a place in the doc and lines of a table of contents work in Viewing and in a past version, where a link to another site now opens in a new window instead of taking the doc’s place.
- Docs on a phone: the mode menu is at the bottom right for someone who may edit, a tap on a heading in the outline no longer brings up the keyboard, and the text starts right under the bar.
- Pages: a field you are typing in gets its focus back after the page changes, also when the browser reports the focus late.
- Sites: an artifact gets one change number for a push that arrives while its folder is being looked at, so a linked computer no longer asks again for what it pushed itself.

### Integrators

- `ArtifactComments` takes `asked_in: "chat"` with `reply`, `resolve` and `reopen`: the agent’s word that the person’s own message in the conversation asked for it. Without it, a thread that was not sent to the agent is still left alone, and the answer says what to do. The daemon and a site’s MCP follow the same rule. See [docs/integrating/tools.md](docs/integrating/tools.md).

## [0.38.0] - 2026-12-26

Work on artifacts you published in a local copy that syncs with the site, keep copies of what others share with you, page through a template’s example before you use it, and carry Open Artifacts as part of your own app.

### Added

- Local copies: an artifact shared live to a site stays on your computer as a whole copy. You and your agent open, edit and comment on it there, also without a network, and it syncs when you open it, when the agent’s turn ends, when you close the page or two minutes after the last change. **Work live** in its menu keeps a connection open instead. See [docs/sharing.md](docs/sharing.md#a-local-copy-on-your-computer).
- A sync joins what both sides changed: files, slides and boards by element, JSON by field, comments by thread, the words of a doc and the cells of a workbook. Where both changed the same thing it asks, in **Settle conflicts** on the page, in the command line or through the agent, and sends nothing of that artifact until then.
- Artifacts other people share with you: as an editor you can keep a copy that syncs, with **Import from link…** in the library, `open-artifacts pull <link>` or by asking your agent. As a commenter or viewer you get a copy of your own. What others write in a synced copy runs restricted on your computer. See [docs/connecting-agents.md](docs/connecting-agents.md#an-artifact-someone-shared-with-you).
- `open-artifacts sync` and `open-artifacts pull`, `Artifact {action: "sync"}` for agents, and the settings `sharing.sync` and `sharing.syncEvery`. The library and Desktop mark the copies that have something waiting and can sync them all.
- Templates: move the pointer across a card’s picture to go through its example page by page, and open **Quick look** to see the pages large and go from template to template with the arrow keys. A template lists its pages in `gallery.pages`. See [docs/library.md](docs/library.md).
- Library: **Duplicate** in a card’s More menu. The copy keeps the thumbnail, and a notice offers to open it.
- Sites: an agent that has only the site’s MCP can look at a page it published. `snapshot` answers a read-only address that works for five minutes, also for artifacts of a type published to the site ([#219](https://github.com/openartifactsai/open-artifacts/issues/219), thanks [@agents-nils](https://github.com/agents-nils)).

### Changed

- What you share live from now on is worked on as a local copy, and `/a/<id>` on your computer opens it there. What you shared live before stays as it was until you choose **Work on a local copy**. A site has to be updated to take copies of Docs and Sheets; until then these are edited on the site.
- Designs and design systems made with a template you did not write run its scripts restricted, as pages do: they reach only their own files, Google Fonts and the sites the template declares. `open-artifacts unrestrict <id>` lifts it. Artifacts made before this are not restricted.
- `/open-artifacts` says that it takes a template too, and a marketplace’s template has one name everywhere, `<template>@<marketplace>`, so a line copied from a start form works on another computer. Command menus list types first, then templates. Existing commands keep working.
- An idle published artifact no longer asks its site for the file list every 30 seconds.

### Fixed

- What you wrote in a doc or a sheet while its site was away is kept in `_agent/conflicts/` and the agent is told; it was lost without a word.
- A site’s home page shows what was added while it opened or while it had lost the site, without a reload.
- On Windows, a save no longer fails because another program, or Open Artifacts itself, is reading the old file (`EPERM … rename`).
- `open-artifacts agents` and Desktop’s Agent plugins page no longer lose the other apps’ install records when `installs.json` cannot be read for a moment.
- `open-artifacts doctor`, `types` and `marketplace build` no longer take seconds to end on macOS.

### Integrators

- An app with an Open Artifacts home of its own can carry it as part of its product: `createHarness({ harness, home, host })` says which types, marketplaces and templates it offers, what is installed from the start and where in the app people do things. `oa.templates` lists, installs, updates and starts templates in your own pages, `embedLibrary({ view: 'templates' })` shows ours, and `onInstallRequest` asks the person when an agent needs one. Nothing changes for an app that does not pass `host` ([#217](https://github.com/openartifactsai/open-artifacts/issues/217), [#218](https://github.com/openartifactsai/open-artifacts/issues/218), thanks [@thinkingjimmy](https://github.com/thinkingjimmy)). See [docs/integrating/host-app.md](docs/integrating/host-app.md) and [`examples/host-app`](examples/host-app/README.md).
- Harness API: `install.request`, `install.requests` and `install.answer` (feature `install.request`, cap `installs`), and the error `invalid_host`.
- `commands.list` gives built-in types, other types, then templates. A template’s entry has `base`, the built-in types it makes, and its `text` names a marketplace’s template by its entry.
- Tools: `Artifact` has the action `sync`, `import` takes an artifact’s address on a site, and the results of a published artifact have `cloud` (`view_url`, `state`, and `owner` and `role` for someone else’s).
- Link: a site says what it can do in `hello.features` (`stores` for Docs and Sheets, `shared` for copies of other people’s artifacts). `link.changes` answers what is new and `link.files` takes a push whole or not at all. Older sites and daemons work together as before.
- A daemon started for an app goes by that app’s `host.json`; the kit replaces one that started with an earlier file.

## [0.37.1] - 2026-12-25

A comment sent on a site says when the agent’s session is closed and offers ways to go on, official templates install themselves when you ask for one, and text is set better in every type.

### Added

- Comments: where the agent’s session is not listening (its app was closed, say), the comment offers to open that session or to hand the artifact to another one. On a site the owner gets **Open its session on your computer** and, where the app allows it, a new session there with the message filled in, also in the Ask pane. See [docs/agent-guide.md](docs/agent-guide.md).
- Claude Code sessions open in Claude Desktop from an artifact’s page.
- Templates: `/open-artifacts <template>` and a template’s address install an official template that is not on this computer yet, and the agent starts using it. Templates of other marketplaces are still installed by you. See [docs/templates.md](docs/templates.md).
- Templates: an artifact made from a template credits Open Artifacts and the template, with links to their repositories, in its metadata block or credit line. Turn it off under **More options** in a start form, in **Settings → Types** or with `open-artifacts config set templateAttribution off`.
- Custom types: a `boolean` input can be on by default (`"default": true`), and `{{^id}}…{{/id}}` in a start prompt keeps its words only when that input is empty or off. See [docs/custom-types.md](docs/custom-types.md).

### Changed

- Agents with the default permissions may install templates from the official marketplace when you ask for one. `allowedMarketplaces` and removing the marketplace still rule it out. See [docs/settings.md](docs/settings.md).
- Docs: new font stacks, line heights and spacing for Latin and Chinese, Japanese or Korean text, with space between the two scripts added on screen and in HTML and PDF exports.
- Slides, Design, Design systems, Dashboards, Sheets, Whiteboard and Motion use the same font stacks and spacing between scripts; a design system’s own typography comes first.

### Fixed

- Comments: one sent while a script the agent runs calls the command line is no longer lost; it waits for the session’s hooks. Claude Code also gets the messages that arrive with `ShowArtifact`.
- A published artifact’s page no longer says “Waiting for the agent” for as long as the owner’s computer is connected when no session there listens. The page follows each change without a reload.
- A site names the agent that has the artifact (Claude) instead of the computer (Open Artifacts daemon).
- Docs: choosing **Comment** from a chart’s, widget’s or block’s menu keeps your typing in the comment box, not in the document.
- Docs: a selected chart is outlined without its caption.

### Integrators

- Link: a site whose `hello` has `features.agents` is told who has each published artifact and whether a message starts a turn there (`POST link.agents`), with no session id, title or model. `artifacts.open_session` on the site reaches the owner’s computer as an `agent-session` event. Older hosts and daemons work as before. See [docs/integrating/wake.md](docs/integrating/wake.md).
- Shell messages: `chrome_hello.agentWaiting` carries the words and choices a comment shows while nothing listens. Pages behave as before without it.
- Harness profiles: the Claude Code profile has `openSession` (`claude://resume`).
- `quickstart` answers `official_templates`, and installs an official template named exactly by `type`; `publish` does so for a `type_url`.
- MCP results carry waiting messages in `structuredContent.messages` as well as in `content`. A tool call with `take: false` leaves them for the session’s hooks, which is what the command line does.
- Templates: `publish`, `adopt` and `read` results name `open_artifacts_repository` and, when known, `repository` in `template`, unless template attribution is off.

## [0.37.0] - 2026-12-25

Choose which agent session gets a comment, put live artifacts on slides, install Open Artifacts as a web app, use it in Korean, and sign Desktop in to sites with their own sign-in.

### Added

- Comments: the agent’s name beside **Send to** is a menu with the session that has the artifact, the other sessions on this computer, and the agent apps for a new one, with its model where the app lists them. Nothing moves until the comment is sent. See [docs/agent-guide.md](docs/agent-guide.md).
- Slides: put another artifact on a slide as a live frame, found by name or by pasting its link. It plays, turns its pages and is edited in place, and is a picture in print, PDF and PowerPoint.
- Slides: edit a chart and its data in the properties panel, give a slide a look (background and ink together), drag selected words, continue numbering across paragraphs and put a text box in columns.
- Slides on a phone or tablet: pan, zoom and pick up elements on the stage and swipe between slides. A phone opens a deck into the show, and the screen stays awake while you present.
- Install a site or your local Open Artifacts as a web app (PWA) with its own icon. When the server can’t be reached, the page says why and opens again by itself ([#216](https://github.com/openartifactsai/open-artifacts/issues/216), thanks [@YIDAISZ](https://github.com/YIDAISZ)).
- Korean (ko) for the home page, settings, the Shell, Docs and Sheets ([#215](https://github.com/openartifactsai/open-artifacts/issues/215), thanks [@mysoniw](https://github.com/mysoniw)).
- Jump from an artifact’s page to the session that owns it (a Codex thread, or the Antigravity app), and see it working as soon as Desktop starts it.
- Desktop: sign in to a site that uses its own provider (OAuth, OIDC or a plugin) in your system browser.
- Claude Code in the desktop app: ShowArtifact shows a picture of the artifact’s first page.

### Changed

- Templates: in the start form, **What to make** and optional choices start as **Auto**, which leaves the choice to the agent and out of the prompt.
- WeChat drafts take a title of up to 64 characters and a body of up to 50,000.
- Slides: the slide menu is regrouped, with a **Move** side menu, and a right click no longer changes the slide in view. A slide can hold up to 5,000 elements.
- Slides: PowerPoint files keep more: narration and other sounds, videos, picture outlines and equations.
- Slides: `check` warns about a script in a slide instead of refusing the deck, reads a deck that names no `format` slide by slide, and says which limit a slide is over.
- Editors: closing a dialog or menu gives the keyboard back to where it was, and focus rings and find marks show in every theme.

### Fixed

- Comments: with no Claude Code session listening, the page asks you to send it a message instead of saying “Waiting for the agent”.
- Comments: a session that has just taken an artifact over is no longer reported as missing.
- Antigravity: adopting an artifact no longer leaves its session shown as offline.
- A type’s own server serves the `apple-touch-icon` its page declares.

### Integrators

- Shell messages: a Shell can let the person choose the session for a comment (`chrome_hello.agentTarget`, `agent_target`, `agent_target_r`, `agent_target_ev`). Pages behave as before without it.
- Shell messages: a live card sends its parent `embed_turn` with the slide it shows, and `#slide-3` and `#slide3` now open a slide too.
- Harness profiles: `openSession` (a deep link or a macOS bundle id) opens an owner session; the Codex and Antigravity profiles have it. `harnesses` says what each app calls its agent (`agentName`).
- An app that wakes only through what each session runs (hooks, no adapter or `nudge`, no `wakesIdle`) is now reported per session. A monitor that reads the event stream names its session with `?monitor=`.

## [0.36.0] - 2026-12-24

Start a template from its card and hand it to an agent, host a site on Azure, and more in Design, Design systems, Dashboards and Whiteboard.

### Added

- Templates: a card on the home page or the Templates page opens one start form, with no prompt to copy. **Hand to** lists the open conversations, the apps that start a session by themselves, the apps opened with the message filled in (Claude Desktop, Claude Code in a terminal, Codex) and **Copy prompt**. The artifact is made first and waits for the agent. In an app’s side panel, Start sends the request into the conversation beside it. See [docs/templates.md](docs/templates.md).
- Self-hosting: a site can keep its catalog in Postgres and its artifacts in Azure Blob Storage, so a container whose disk does not last loses nothing. [docs/hosting-azure.md](docs/hosting-azure.md) and `deploy/azure/` set up Azure Container Apps; neither has been run on Azure yet.
- Design: resize elements by their handles, with **Lock ratio** and four corner radii; play artboards in full screen; **Paste to replace**, replace a picture and drop media into an artboard; export every page at once as PDF or PNG.
- Design systems: live HTML pages, grouped in the sidebar, and a printed brand book.
- Dashboards: named versions and **Auto-publish** in the version history, and a Google Sheet as a source.
- Whiteboard: a board shown inside a page, a deck or a canvas is a small live view, and a card of a board on a board is live too. Text has **Clear formatting** and a panel of sizes; shapes have Lock ratio and resizing from the center.
- Docs: **More → Add spaces around Latin text** puts the missing spaces between Chinese or Japanese and English or numbers, with Undo.
- Yoruba joins the languages.

### Changed

- WeChat drafts have comments open unless you turn them off. An account that cannot have comments gets the draft without them, and is told so.
- A template’s start prompt can leave the base to the agent; the form shows **Agent decides**.
- Docs: a copied or downloaded chart or diagram is at least twice its size on screen.
- Dashboards: each way a source can fail has its own words, and Retry keeps the notice in place while it loads.
- Design: a right click takes elements only in the artboard you are working in; undo steps carry over an edit made elsewhere; a still artboard opens as a screen of Prototype view; the bars step aside while a prototype plays.
- With reduced motion, SVG animations that never end are held still.

### Fixed

- Claude Code desktop app: a comment now wakes the idle session.
- Sheets: copying a chart puts its picture on the clipboard.
- Docs: Word import keeps quotes written as one-cell tables and titles set by hand.
- Copilot: a plugin installed from another folder can be updated, repaired and renamed again.
- OpenCode 2 development builds are offered the plugin.
- A plugin in Codex no longer looks turned off because of a list that follows it in Codex’s settings.
- Design systems: on Windows, a file that another program holds for a moment is no longer taken for one that is gone, nor does it make a sync fail.
- Whiteboard: changes to the same text made offline are both kept, and finishing a quick resize no longer drops elements of other pages.
- Slides: a live card without a fill can be clicked, and a deck inside another page takes the keyboard when pressed.
- Design: a download turned away for a moment can be saved again.

### Integrators

- Harness profiles take `link`: the app’s own link that opens a new conversation with the message filled in. The `claude-code` and `codex` profiles ship one. See [docs/spec/profile.md](docs/spec/profile.md#link).
- `GET harnesses` lists `link:<harness>:<link>` starters (`mode: "link"`, `pluginMissing`), the daemon’s `platform`, and `waiting` sessions. `artifacts.start` with a link answers `{ started: false, opened: true }`. `OPEN_ARTIFACTS_APP_LINKS=off` offers none.
- Home page embeds: with the host cap `message` (`onMessage` in `embedLibrary`), a template starts in the conversation beside the page, and `open_artifact` carries the message to send.
- Embedded pages: `embed_part` says when the part an address names is gone or back, and a live card’s `embed_escape` gives the keyboard back.
- An error body can carry `refusal`, a type’s own word for why it refused a call.
- The runtime contract is 1.11.0: versions carry a name, a write that is not a JSON object is answered with 400, and a page is told whether people outside have written.
- The Claude Code plugin has a second Stop hook, `open-artifacts watch --rewake`, for its desktop app.
- The Shell and MCP App frames allow `screen-wake-lock`.

## [0.35.0] - 2026-12-22

Send a doc to WeChat, Feishu, Google Docs or a program of your own, a new Share dialog, pages that can use your camera and microphone once you allow it, and a plugin for Trae.

### Added

- Docs: send a doc from **Export → Send to**, with `open-artifacts send`, or by an agent you let share. It goes with a title, summary, cover and the service’s own fields, says what did not come along, and can update what was sent last time.
- **Settings → Send targets** and `open-artifacts send targets`: the accounts and programs a doc can go to. Keys stay on this computer and are shown by their last four characters, an agent can never set one up, and **Test** says what is wrong before anything is sent. See [docs/send.md](docs/send.md).
- WeChat gets a draft through its official API, and nothing is published. Charts, diagrams, SVGs and cropped pictures go as PNGs, links to other sites become notes at the end, and code and wide tables scroll sideways on a phone.
- Feishu and Google Docs take the Word export with your own sign-in; a Google Doc can be updated in place.
- A program of your own can be a send target ([how to write one](docs/integrating/send-program.md)). The Docs type also exports `article` (HTML with its pictures in a folder) and `facts` for programs.
- Docs: **Copy HTML** where the doc has a public address, such as on a site, with every picture at an address of its own.
- Pages: a page that declares camera, microphone, speech recognition, screen sharing, MIDI, motion or location can use it after you press **Allow**. **Permissions** in the title menu takes it back. Desktop gives the camera, microphone and location to artifacts on your computer.
- Trae: `open-artifacts agents install trae`, or Desktop’s **Agent plugins** page, installs the plugin and its hooks, and the release has `open-artifacts-trae.zip`. Checked so far in Trae 3.6.38 on macOS (international): the plugin loads and its tools connect.

### Changed

- **Share** is a dialog in the middle of the window. A gear opens its Settings, with the title and the thumbnail (take a screenshot, upload, drag or paste a picture).
- **Export** lists each format once: a click exports with the default named on the row, and the menu at its end has the other sizes, papers and ranges. The less used formats are under **More formats and apps**.
- Docs: charts and drawings in Word, PDF and downloads are sharper and use the font the page shows them in.

### Fixed

- Docs: a click on a tab link opens that tab.
- Docs: Markdown bold, italic or struck words that open on code or an escaped character end where they were closed.
- Editors: a long task no longer leaves a page without what its host gives it, such as a Sheet showing “Open this Sheet in the host.”
- Windows: writing a doc, a Sheet or a page’s comments while another process writes it no longer fails now and then with “EPERM: operation not permitted”.

### Integrators

- New harness profile `trae` (MCP with `--no-workspace`, `claude-code` hooks, `wakesIdle: false`).
- Shell messages: `devices`, `devices_r` and `devices_changed` carry a page’s device requests to the Shell, which answers `unavailable` for a device its own document cannot delegate. A host that frames the Shell must delegate a device for pages to use it.
- `ChromeFormat.variants` now share the format’s row: pressing the row exports the first variant that is not disabled, so put the usual one first.
- A host that keeps artifact details itself (`setDetailsHost`): they are now on the Share panel’s Settings page and **Edit thumbnail**; the callbacks are the same.
- MCP tools: a `send` call with `to` needs `may.modify`, and `Artifact` is marked `openWorldHint` once agents may send to a target.
- Share services: a doc’s revision can carry `_pictures/<key>.png`, and for other sites to show them their answers must not send a `Cross-Origin-Resource-Policy` of `same-origin` or `same-site`. See [the share service spec](docs/spec/share-service.md).

## [0.34.2] - 2026-12-22

Anonymous statistics you can turn off, install counts for official templates, one prompt behind a template's start form, documents and canvases that reopen where you left off, and cards in chat that do more.

### Added

- Templates: each official template shows how often it was installed, on the home page and in Templates. Installing one adds to its count; the dialog and the command line say so first, and only its name and version are sent.
- Anonymous statistics: at most once a day your computer sends a few counts under names from fixed lists, with no identifier. It starts a day after a notice is shown, and **Settings → Statistics**, `open-artifacts statistics off` or `DO_NOT_TRACK=1` turns all of it off. Every request sent can be read word for word; [docs/statistics.md](docs/statistics.md) says exactly what is sent.
- Templates: the start form shows the prompt as you fill it in, and **Copy prompt** and **Start** use that exact text. It has a language choice (Auto or one of ten), keeps the less common inputs under **More options**, and is also in the install dialog, as **Install and copy** and **Install and start**.
- Docs, Page, Design and Whiteboard open where you left off: the tab and the words you were reading, the scroll position, or the page. A link to a place still wins.
- Sites: a shared link has **Show QR code** for a phone, and the site’s card on your computer has **Copy preview link**.
- Sites: a design preview added to a phone’s home screen opens as an app of its own, filling the screen.

### Changed

- Cards in chat: you can turn through the pages of every type, not only slides; **Open in browser** opens at the same place; **Send comments** says what happened, or that there are no comments yet; and where an app keeps the live page out, the card shows a picture of it.
- ChatGPT connector: on a site, the card shows the artifact itself, read-only.
- Templates: a long pasted text goes into the prompt after the list of inputs, so the list stays readable.

### Fixed

- ChatGPT app: **Open in browser** on a card opens the artifact.
- Sites: signing in comes back to the page, slide or screen the link opens.
- Design: a phone screen opened in a preview on a phone of its size reaches the corners.
- Page: reloading a page with a header that stays put no longer goes back to the top.

### Integrators

- Anonymous statistics are new, with a `statistics` setting. Start your daemon with `OPEN_ARTIFACTS_STATISTICS=off` to keep them off for your users; do not change their setting for them, and call `statistics.notice` only if your interface showed them the notice. A site never counts or sends anything. See [the runtime guide](docs/integrating/runtime.md#anonymous-statistics).
- MCP Apps: `ArtifactPreview` takes `since`, `comments` and `open` and answers with a `stamp`; the default view uses it where the host keeps the page out; `ShowArtifact` offers the `global` and `thread` entrypoints. [The tools reference](docs/integrating/tools.md) lists what the cards use of your app.
- `artifacts.create` takes a start form’s whole prompt as `start.request` and uses it word for word; it answers `start_prompts` for any type that has them. A wake request may carry `note`, what the daemon adds for the agent beside the person’s words.
- `protocol`: `mcp-card.ts` and `statistics.ts` are new exports.

## [0.34.1] - 2026-12-22

A plugin for Grok Bot, a language setting with Chinese in more editors, design system copies that keep themselves up to date, and fixes to the Ask pane, Templates and Docker builds.

### Added

- Grok Bot: a plugin that has a Bot run Open Artifacts on your own computer. It is one skill, given to the Bot as a ZIP (`open-artifacts-grok-bot.zip` in the release). Desktop’s **Agent plugins** page has Install or Update for it, which opens Grok Bot with the message to send; `open-artifacts agents guide grok-bot` gives the same message.
- Language: **Settings → Language** (or `open-artifacts config set language`) picks the interface language over the browser’s: English, 简体中文 or Português (Brasil).
- Chinese: the Docs and Sheets editors speak Simplified Chinese, and the design system editor Simplified and Traditional Chinese.
- Sheets: filters and conditional formatting rules can be typed in Chinese.
- Docs: a table can be copied as Markdown or as a PNG from its menu.
- Design systems: **Automatically sync updates** in a canvas’s or deck’s Theme tab keeps its copy up to date with the system. It is off by default, for owners and editors who can open the system, and it pauses and says why instead of copying over changes made in the copy.
- Templates: a Refresh button beside the search reads every source at once.

### Changed

- Motion: a narration line with no recording shows as a caption for its own seconds, so a film can be written and timed before it has a voice.
- Templates: opening them reads the official marketplace again when its list is more than a day old.
- Cloudflare: Link API and `/mcp` requests and an artifact’s details take fewer D1 round trips.

### Fixed

- Ask pane: a request typed in an editor’s own Ask field (the bar under the slides, the design’s composer, the board’s Ask panel) now shows there with its reply.
- Editors: Slides, Design, Design system, Data and Whiteboard open in the browser’s language, as the toolbar around them does.
- Docs and Sheets: Chinese input and keyboard fixes. The slash menu opens after Chinese or Japanese text and with `／`, and F6 reaches the bar of the selected cells in Docs.
- Design systems: a Sync from the Theme tab is in the version history under whoever pressed it, and reaches the library, linked computers and a site’s plugins.
- Home page: the Page type is named, with one line saying what it makes.
- Docker: the image builds again.
- E2E: a suite run with `node --test` no longer writes into your real `~/OpenArtifacts` or looks for your agent apps.

### Integrators

- New harness profile `grok-bot`. Profiles have a new optional `cli` field, the command line the agent runs, written before every command in its skill and `quickstart`. It is read only from a profile file on disk, never from an adapter.
- The command line takes `--harness` and `--session-env` before the command name, naming the app and its session for the whole command.
- `protocol`: `isAskRequest` is new. `userText` is now set for requests typed in an editor’s Ask field too, not only those from the Ask pane, and the wake message names the request id to reply to for them.

## [0.34.0] - 2026-12-21

Artifacts can now be given speech, transcripts, pictures, music, sound effects and video; you can choose how much your agents may do, and open your library from your other devices over HTTPS.

### Added

- Media: an artifact can be given speech, a transcript, pictures, music, sound effects and video clips, saved as its uploads with a record of how they were made. The agent app's own tools come first; otherwise a source you set up in **Settings → Models** or with `open-artifacts media` does (OpenAI, ElevenLabs, Google Gemini, Volcengine Ark and more speech vendors through Speech SDK in the new `@openartifactsai/media-providers` package, a command of your own, or a connector's tool such as ElevenLabs' or MiniMax's MCP server).
- Media: agents call `Artifact {action: "call", name: "media"}`, and every type's instructions open with what can be generated now; pages and editors use `use("media")` after you allow the kind for the artifact, within hourly limits, with usage counts shown in Settings and the Shell and exportable as JSON or CSV. Motion, Slides and Docs have buttons for narration, captions and pictures.
- Media on a site: people who can edit an artifact use their own key, kept in their browser, or the site's own source (a host plugin's `media` hook; `OA_MEDIA` turns viewers' keys off). Video is not made on a site.
- Agent permissions: **Settings → Access & limits** (or `open-artifacts config set agentAccess`) picks `protected` (the default), `sharing` (agents may also share and publish) or `full` (agents may also run administrative commands). Only you can change it, and model and media sources stay yours at every level.
- Remote access: `open-artifacts access enable` serves your library over HTTPS to your own browser on another device, with one-time sign-in codes and a way to close one or all sessions. The daemon stays private by default.
- OpenCode Desktop 2.6.4+: the artifact side browser and the library work again.
- E2E: media suites (`media`, `media-tools`, `media-adapter`, `page-media`, `editor-media`, `home-media`, `host-media`, and an opt-in `media-live` that calls real vendors).

### Changed

- Quickstart: it picks a type only when the intent names it exactly (id, title or listed intent); any other request gets a catalog of templates and types for the agent to choose from.
- Templates: **Ask your agent** prompts keep your preferred output language, using what the agent knows about you when you give only a link.

### Fixed

- Antigravity: comments wake the right conversation again, subagents no longer take over a session or its inbox, and stale hubs are skipped.
- Editors: comments on an artifact no agent owns now say to hand it over in Ask Agent instead of showing Sent or Waiting.
- Desktop: installing and removing the Gemini app connector now registers it in Gemini, checks it and repairs an incomplete setup.
- Live pages: stale file events no longer interrupt a live update, and edits made during a sync download are kept for the agent to resolve.
- Design: switching an artboard into play mode while its frame loads no longer crashes.
- Templates: lifting a template's restriction reopens it in every local tab.
- Library: filter options stay reachable in short browser windows.
- Motion: focus stays in the Export dialog, including in full screen and with the on-screen keyboard open.

### Integrators

- New feature `media.create`: an adapter whose caps declare `media` answers `media.create` for the kinds it lists, takes `media.cancel` and may send `media.progress`; the stdio bridge forwards all three.
- `harness-kit`: `createHarness({media})` with `mediaCapsOf`, `MediaOptions` and the media types; `MEDIA_REFUSAL_CODES` is exported. `testing` gained the matching fake-daemon calls.
- Harness profiles: new `agentMedia` field, set to `["image"]` in the `antigravity`, `codex`, `doubao`, `grok` and `minimax` profiles.
- Shell and page messages: added `media_call` and `media_ev` for sites that make media.
- Quickstart answers `match: "exact"` with `create`, or `match: "none"` with `recommended: null` and a `catalog`; a host that relied on a recommendation for free text should pass a type id (`examples/harness-stdio` does).
- `AGENT_PROMPT_VERSION` is now 9.

## [0.33.1] - 2026-12-21

Templates gain `.zip` export, GitHub folder installs, `/open-artifacts new-template`, a Library shelf, and an editable "Ask your agent" prompt box, alongside Design `#preview-<name>` links, Docs and Desktop fixes, and fewer Cloudflare D1 round trips.

### Added

- Templates: export your own types as `<id>-<version>.zip` (`types.pack`, returning `check_failed` when share checks fail), install from `.zip` (lenient with Finder's `__MACOSX/` and dotfiles), folders, or GitHub repository folders (`owner/repo[/path][#ref]`, refusing marketplaces with `is_marketplace`), and update them with `types update`.
- Templates: `/open-artifacts new-template` guide and "Make your own template" / "Install from a file or GitHub…" flows on the home page, plus English and Chinese docs covering making, sharing, and installing templates.
- Design: `#preview-<name>` link shows a single artboard alone (including on phones) with the Shell bar hidden, viewer-only access, and a viewer QR code plus "Copy preview link" in the Share panel.
- E2E: new `template-sharing` test suite covering `.zip` export, local/GitHub install, and marketplace refusal.

### Changed

- Library: installed and official templates sit in a scrollable Templates shelf below the built-in type tiles, and "Your artifacts" heads the grid with counts and the search, filter, and layout controls; bottom-edge menus flip up to stay in view.
- Templates: start forms, details, and official install dialogs show an editable "Ask your agent" prompt box (with Copy / "Install and copy") in place of Copy prompt, and the daemon resolves `open-artifacts://type/<slug>@<marketplace>` directly from cached marketplace reads.
- Desktop: the sidebar's Recent list shows all unpinned artifacts (up to 500) and scrolls.
- Docs: chart captions can be selected and edited.
- Cloudflare: reduced D1 round trips per app request (reading session/user/groups together, parallelizing access lookups, reading folder chains and facts in one tagged query, and ordering Share panel members by `sharedAt`).

### Fixed

- Cloudflare: keep catalog, package table, and older type-instruction startup independent across requests so an interrupted D1 operation does not break subsequent opens.
- Runtime: let editors open when the Shell grants a capability late instead of expiring pending requests at discovery.
- Templates: fall back to the base type's `reference/` when reading a template reference.
- Docs: pair footnotes across ops in an update, parse `<figure>` markdown, and warn on broken footnotes.
- Desktop: render automatic Design thumbnails at preview size independent of canvas zoom, refreshing older captures while preserving chosen covers.
- E2E: launch Chrome in English regardless of host locale, and update template test assertions for the Templates shelf and Export button.

### Integrators

- Added `#preview-<name>` to `DESIGN_PLACE_FRAGMENT` and `DESIGN_PART_FRAGMENT` and exported `DESIGN_PREVIEW_FRAGMENT` in `packages/protocol/src/shell.ts` so embedded and top-level Design links can request the bar-free, read-only single-artboard preview (`design_view=part`).

## [0.33.0] - 2026-12-20

Templates and marketplaces come to the home page, Desktop, and the CLI, alongside sharing custom-type artifacts as self-contained pages, Page capture upgrades, shared folder fixes, and Gemini app support.

### Added

- Templates: types with `base` act as templates on top of built-in types, with starters, start forms, localized cards and buttons, `types from` (including saved pages), `types check`/`pack`, and Uninstall for user-folder templates (`~/.agents/artifact-types`), which moves plain folders to `<home>/trash/types/`.
- Marketplaces: `open-artifacts marketplace` (`add`, `list`, `update`, `remove`, `build`), `types search`, and `types install <slug>@<marketplace>` read marketplaces from GitHub, URLs, or local folders, verify entries against locks, report update diffs, and ship official gallery templates (`translate`, `xiaohongshu-book-cards`, `podcast-digest`, `tech-talk-deck`).
- Home page and Desktop: Templates view with source chips, counts, one-click Install/Update/Uninstall, Use and start forms, two-step marketplace addition, a narrow layout below 600px for agent app side panels, Desktop sidebar rows (Templates, and Agent plugins above Settings), and install-link confirmations.
- Flattened sharing: artifacts of custom types with their own page can be shared as self-contained pages (carrying `index.html`, `artifact-type/`, and `_artifact.json`), and copying them back restores the original type when installed here. Shares also gain a template switch (`--template on|off`).
- Gemini app: new `gemini` harness profile, MCP-only chat-app handling (drive roots and temp folders are not treated as workspaces, and apps without `sessionEnv` or `hookDialect` share the `app` session), and `open-artifacts agents install gemini` (plus Desktop's Agent plugins entry) installing a light plugin whose `mcp.sh` finds Node.js 22.18+ or Desktop's executable.
- Page: `screens_dir` handoff, even long-page screenshots, unified references, upgraded snapshot checks, and pasted comment screenshots.

### Changed

- Prompts and discovery: `AGENT_PROMPT_VERSION` 8 writes via `Artifact publish {url, files}` when file tools are unavailable; `quickstart` lists templates separately and returns only candidates; platform template rules stay separate from author lines.
- Library and sharing: installed template tiles show their own icon (via `oa-thumbnail://type/<id>` in Desktop); moving into a shared folder is labeled "Move and share"; shared folders send missing previews for live revisions, open every item at its own link, and stop everywhere on Stop.
- Marketplaces: browser repository URLs are accepted as-is, entries report file counts and sizes and can be previewed before adding, and adding, removing, or updating marketplaces is refused inside agent sessions.
- Frame host and templates: page mode serves, lists, and writes an artifact's own `artifact-type/` folder; pages from third-party templates run restricted until lifted; start-form requests hand off via the unowned inbox.

### Fixed

- Design: forms keep their style when one of their controls is named `style`.
- Page: hardened CSS `url()` capture and fixed hover/click horizontal scroll.
- Library and Desktop: carried template `uid` on artifacts, fixed "1 entries" wording, passed which target was missing on marketplace `not_found`, and reused cached file hashes only once timestamps settle.
- Stabilized the server SDK snapshot motion test and updated route, Hermes, and E2E assertions.

### Integrators

- Added the shipped `gemini` harness profile (`packages/daemon/harnesses/gemini.json`: L1, `mcp`, `inbox`, `open` browser). Also raised `AGENT_PROMPT_VERSION` to 8 and updated MCP bridge handling so L1 profiles without `sessionEnv` or `hookDialect` started in non-project folders (drive root, temp folder, Windows folder) use the shared `app` session instead of creating a temp workspace.

## [0.32.1] - 2026-12-19

Docs gains themes, media cropping, writing and spelling tools, grouped menus and drag handles for charts, diagrams and tables of contents, plus a simpler Share panel with one Copy link and settings behind a gear.

### Added

- Docs: paragraph and theme controls, writing and spelling tools, media cropping, and a final-text preview that keeps edits as suggestions.
- Docs: drag-and-action dots beside charts, diagrams, and tables of contents to move them whole or open their menus (with F6 keyboard access).

### Changed

- Docs: chart and diagram menus are organized in groups (Comment / Add a reaction, Edit data / Copy as image / Download as PNG, Set size / Full page width, Delete). View code and Refresh are removed, and the bar's Set size button moves into the menu.
- Docs: tables of contents render as grouped, indented rows that highlight on hover and link edge to edge, instead of inline blue links; the top-right bar is removed.
- Docs: copied charts are independent, linked data is protected, reviewed chart changes can be undone, and cropped images and chart sizes are preserved across exports.
- Share panel: general access ends with a role picker and one Copy link button; link actions (turn off, reset, address, QR code, Tailscale link) move into the menu beside it, and viewer-export, ask-the-agent, and default design system switches move to Settings behind a gear.
- Share panel: open site cards show only who has access, general access with its role, one Copy link, and a status/sync line; Update automatically, Allow copies, folder link behavior, account/Manage all shares/Sign out, and Stop sharing move behind the card's gear.

### Fixed

- Docs: closing a menu returns keyboard focus to the text only when nothing else holds it, so F6 focus on drag dots is preserved and dots stay beside their own block.

## [0.32.0] - 2026-12-19

Major Slides upgrade with charts, code frames, animation timing, rulers, PDF/PPTX import, and edge-to-edge presentation, plus stale daemon lock recovery and Desktop release stability improvements.

### Added

- Slides: native data charts with inline editing and native PPTX chart export.
- Slides: diagram editing, connector routing, layer controls, and object hyperlinks.
- Slides: sandboxed code-frame embeds with live stage rendering and PPTX still export.
- Slides: slide transitions, element animation timing, playback order, and PPTX animation export.
- Slides: stage rulers, custom snap guides, and 8-handle multi-selection resize.
- Slides: PDF and PPTX deck import, empty-deck import entry, and PDF export page-range selection.
- Slides: rich speaker notes display, superscript/subscript, line spacing/markers/tabs, math OMML export, picture reflection/contact-shadow export, Yoruba locale, and HTTP range serving for slide media.
- Slides: when the rail is hidden, slides appear as lines along the stage's edge; hovering, focusing, or tapping morphs them into a thumbnail card.

### Changed

- Slides: in Presentation mode (and exported HTML), slides whose aspect ratio is close to the window's fill the spare bands with their own edges instead of black bars.
- Slides: the Download button is omitted from the top-right card inside the Shell, since Share → Export already lists every format.
- Slides: Lock ratio is shown only where it applies, and ellipses lock by default only when they are true circles (or 256px-radius boxes).
- Slides: the rail header matches the properties panel header height (40px), and every rail thumbnail keeps a 4px drop gap above it.
- Desktop release workflow: native Desktop tests run in parallel with packaging, verify immutable assets before uploading missing files, and check public downloads in fresh directories. Windows Desktop release regressions also run in regular CI.

### Fixed

- Daemon startup takes over a stale `daemon.lock` when another process has reused the old PID, instead of blocking MCP startup until removed manually (refs #197).
- Stabilized hidden editor focus and Desktop test socket teardown between scenarios.
- Made the CLI streaming test wait on reader acknowledgement instead of elapsed time.

### Integrators

- Runtime docs updated to describe the new `daemon.lock` takeover behavior when another process reuses a dead daemon's PID. None of the Harness API, Shell messages, wake, or kit interfaces changed.

## [0.31.4] - 2026-12-19

A site's own name and icon on its pages, update controls on the home page, and a Design artboard that can be linked, shown alone and opened on a phone.

### Added

- A site with `OA_SITE_NAME` and `OA_SITE_ICON` set now shows them on its pages: the browser tab title and icon of the home, sign-in, linking, sharing and error pages and a type's page, and `/favicon.ico`.
- The home page checks for a runtime update when you open it, and the version dialog and Settings -> About gain Check for updates, an update mode (auto, prompt or bundled) and Restart now.
- On a network share, each invitation link has a QR code button, so a phone on the same network can open a design by scanning it.
- A page or app that frames a Design canvas at `#artboard-<name>` or `#play-<name>` now shows that artboard alone, view-only and fitted to the frame; an interactive one plays and its links move between screens.

### Changed

- While one Design artboard is shown on its own, the address follows it as `#play-<name>` and tracks each step to another artboard, so a reload or a copied address keeps the artboard. A `#play-<name>` link plays the artboard as Play full screen does.
- A host hears a Design's place and can send one with `goto`, which takes `#page=`, `#page-`, `#artboard-` and `#play-` places.
- `check` warns when a Design of several artboards launches one full window (`{"view":"focused"}`), and the Design guide says to use `{"view":"canvas"}` unless that is wanted.
- The Design guide notes that a place link also works after an invitation link (`/s/...#play-<name>`).

### Fixed

- A snapshot at an earlier version now removes its temporary copy of the project before it answers.

### Integrators

- Shell and host: `design_page` carries `hash` while an artboard is shown on its own, and a Shell that ignores it keeps the page; a host also hears `place` and may send `goto`. None of the Harness API, wake or kit interfaces changed beyond what the Shell messages above describe.

## [0.31.3] - 2026-12-18

Embed other artifacts live inside pages, mirror existing web pages with `capture`, and catch failed loads in page snapshots.

### Added

- Pages can embed other artifacts live in an element using `use('embed')` and `embed.render(element, { slug })`, whole or at a named part, both locally and on hosted sites. On hosted sites, the page's Shell draws the embedded artifact's Shell as an overlay for viewers who have access to it.
- The page type adds a `capture` action that mirrors a web page's rendered HTML, stylesheets, fonts, images, media, and screenshots into the page folder via headless Chrome, with guidance in `from-a-page.md` for translating or rebuilding existing pages without redrawing them.
- Page `snapshot` reports failed resource requests and console errors inside the page frame, lists clickable elements with ready selectors, and accepts up to 10 `clicks` to capture states after real clicks.

### Changed

- Page guidance adds a script snippet to preserve changed non-secret form fields across reloads via `hot`, and refines writing, design, and planning guidance for pages.

### Integrators

- The daemon's `artifactInfo` now includes the target artifact's `id`.
- Added Shell embed overlay messages (`embed_frame`, `embed_place`, `embed_drop` from inner shell to Shell, and `embed_event` back) and server-side `FrameEmbeds.resolve(link, req)` support.
- `/a/<id>` allows `frame-ancestors 'self'` (plus portals) when requested with `open_artifacts_embed=1` for an artifact's own Shell, while keeping `X-Frame-Options: DENY` for other responses. Artifact Shells allow `frame-src 'self'`.
- `editable: false` opens an embedded Shell with `open_artifacts_card=read`; page inner shells pass `card=read` to frame-host requests so servers enforce read-only view access.

## [0.31.2] - 2026-12-18

Switch sites from Desktop, comment on any page and add timed titles, maps and effects to Motion scenes.

### Added

- Desktop lets you add, manage and switch sites from the title bar. It suggests a short name when you add a site.
- Motion supports timed title cards, maps and scene effects.

### Changed

- Anyone with comment permission can use the Shell's comment button, keyboard shortcuts and pins on every page. Pages still declare `comments` to call the comments API themselves.

### Fixed

- Changing the role for a verified email address updates its existing artifact or folder grant without leaving the old role in place.
- Site refreshes retain fresh results when requests overlap. Link sign-in uses the address offered to the signed-in account when the public site document omits it.
- Fixed TypeScript declarations for Motion and Desktop's default design systems.

### Integrators

- Clients send `X-Open-Artifacts-Features: account-live` on `GET /api/v1/me`. Sites can use this signal to offer a Link endpoint per account. The public discovery address takes precedence.
- Page integrations can omit `comments` when they only need the Shell's comment controls.

## [0.31.1] - 2026-12-18

Capture a previously approved version, choose a default design system, and read docs more easily on a phone.

### Added

- Comment pins show participants and agent activity. Place page comments with Tab and Enter and group nearby drafts.
- Agents can list version history and request a snapshot of a retained version on supported canvases. Each MCP publish on a site records a version.
- Choose a default design system for new designs and slides by folder, person, or site. Viewers can see when a canvas uses an older copy.
- Embed a YouTube video in a doc by pasting its link.

### Changed

- Docs adapt text and margins to small screens, give CJK text more line spacing, and group widget actions in a menu. Charts can use the full page width.

### Fixed

- Shared MCP bridges use the session and workspace of each call. When several conversations match, feedback stays available for handover instead of going to the wrong session ([#194](https://github.com/openartifactsai/open-artifacts/issues/194)).
- A design system comment still opens with its saved picture after the item it marked is removed.
- Local pages pick up their first HTML file and changes to capability declarations even when the folder watcher misses the update.
- Local editors pick up external edits even when the file watcher misses a change. Stopping the local server no longer waits on unresponsive WebSocket clients.
- Wide tables scroll independently in read-only docs, and charts keep their width on phones.
- Hardened file serving so uploaded and stored files cannot run with the site's privileges.

## [0.31.0] - 2026-12-17

Bring your own fonts to Design, start a whiteboard from a card and update Desktop and its runtime together.

### Added

- Design accepts font files, prompts for missing fonts, outlines artboards an agent is editing and supports twelve more languages.
- Whiteboards offer starter cards, route arrows around items and let an embedded page request a connection to the board.
- Each agent plugin has its own release ZIP. The quick start also shows how to install directly from each app.

### Changed

- Where Desktop supports automatic updates, one update covers the app and its runtime. A dot on the version marks unread release notes.
- Cloudflare sites can let the hub hibernate while computers stay linked and tabs stay open. **Update the site and every connected computer, then reload open tabs** to get the savings.

### Fixed

- Design asks once about an external artboard change even if a save finishes while you decide.
- Design System keeps focus through undo and rename, preserves nested list numbering and handles tables pasted with text.
- Sheets shows TODAY and NOW on opening and lets idle Cloudflare objects sleep.
- On Windows, DeepSeek Harness releases its executable on exit so its updater can replace it. Temporary folder cleanup failures no longer hide CLI results.

### Integrators

- Set `daemon.endWithApp` in harness-kit to stop a newly launched daemon and its type servers when the calling process exits. Existing daemons are unaffected. The DSH desktop plugin enables this on Windows by default.

## [0.30.0] - 2026-12-17

Preview artifacts in four desktop clients and select a stretch of a Motion film to comment on or play in a loop.

### Added

- Codex Desktop, GitHub Copilot, Claude Desktop and OpenCode can show interactive, read-only previews through MCP Apps. Browse slides, explore saved dashboard data or open the editor at the selected slide.
- Scrub directly on Motion scene cards. Drag or click twice to select a range, then add a timed comment or loop the selection.
- Preview sketched styles before making a film and adjust the size, shape and placement of a filmed voiceover's camera view.

### Changed

- Motion saves long video exports as it renders them and reports progress by phase. Trimming a scene now warns when voiceover lines overlap.
- The Copilot package follows the Agent Plugins 1.0 layout.

### Fixed

- Large MOV exports use less peak memory while retaining unsaved frames if a write fails.
- Embedded artifacts open the library and sign-in page in a new tab and show a confirmation inside the frame after moving an artifact to the trash.

### Integrators

- An embedded artifact sends `shell_hello` to its configured framing origin on load and when its title changes. Portals can keep their title and address in sync when a user switches artifacts.
- Cloudflare builds accept a custom Worker entry through `OA_WORKER_ENTRY`. Room folders are now mounted by object identity.

## [0.29.0] - 2026-12-16

Teams can share folders and artifacts with sign-in groups, choose where new work goes and manage member sessions on hosted sites.

### Added

- Share a folder or an individual artifact with a group from your sign-in provider. Folder access extends to subfolders ([#173](https://github.com/openartifactsai/open-artifacts/issues/173), [#174](https://github.com/openartifactsai/open-artifacts/issues/174)).
- Choose a personal default folder for new site artifacts. An explicit destination takes priority ([#173](https://github.com/openartifactsai/open-artifacts/issues/173)).
- Site admins can look up a member, end their sessions and revoke their agent tokens without disabling the account ([#169](https://github.com/openartifactsai/open-artifacts/issues/169)).
- On one-domain sites, admins can see a read-only list of built-in editors in Settings ([#171](https://github.com/openartifactsai/open-artifacts/issues/171)).

### Changed

- Desktop opens external site sign-ins in the system browser ([#172](https://github.com/openartifactsai/open-artifacts/issues/172)).
- Linking accounts by email now requires a verified address on both accounts. Thanks to [Qedix by Qohere](https://qedix.qohere.ai) ([@qedix](https://github.com/qedix)) for privately reporting this issue.

### Fixed

- Live sync keeps its retry schedule while files change, preserves completed changes after an interruption and cleans up temporary files after failed writes ([#175](https://github.com/openartifactsai/open-artifacts/issues/175)).
- Site APIs and plugin routes return renewed session cookies ([#170](https://github.com/openartifactsai/open-artifacts/issues/170)).
- Artifact ZIP uploads and imports accept explicit directory entries ([#168](https://github.com/openartifactsai/open-artifacts/issues/168)).
- Docs keeps lock details clear of the heading and lets owners expand the note to unlock the document ([#167](https://github.com/openartifactsai/open-artifacts/issues/167)).
- The Docker host image includes the type reference guides that agents read over remote MCP ([#166](https://github.com/openartifactsai/open-artifacts/issues/166)).

### Integrators

- Portals can filter the library by folder and include its subfolders. Results respect the caller’s access ([#173](https://github.com/openartifactsai/open-artifacts/issues/173)).
- Sign-in plugins and OIDC providers can supply groups for sharing. Grants distinguish groups from different providers ([#173](https://github.com/openartifactsai/open-artifacts/issues/173)).

## [0.28.6] - 2026-12-15

Hosted sites can let trusted portals display individual artifacts and notify plugins when comments enter the owner’s outbox.

### Added

- Site administrators can allow trusted portals to embed individual artifacts with existing access permissions. Other site pages remain protected ([#164](https://github.com/openartifactsai/open-artifacts/issues/164)).
- Site plugins can subscribe to queued Page comments and editor feedback ([#165](https://github.com/openartifactsai/open-artifacts/issues/165)).

### Fixed

- Staged page requests stay out of delivery plugins until the owner confirms them, on both Node and Cloudflare ([#165](https://github.com/openartifactsai/open-artifacts/issues/165)).

### Integrators

- Set `OA_FRAME_ANCESTORS` to allow trusted portal origins. Hosted frames do not participate in the local Shell host protocol.
- Subscribe to `agent.comments_queued` for a stable ID per send. Drafts, denied requests and directly delivered requests do not trigger the event. Link or remote MCP still handles delivery.

## [0.28.5] - 2026-12-15

Hermes gateway profiles now keep their Open Artifacts sessions and publishing accounts separate.

### Fixed

- Hermes uses each profile’s own CLI, session map and site credentials even when profiles share a plugin folder. Profiles without a configured Open Artifacts home get a separate runtime directory ([#163](https://github.com/openartifactsai/open-artifacts/issues/163)).
- Corrected Brazilian Portuguese labels and messages in Slides, including the table, crop and canvas commands ([#162](https://github.com/openartifactsai/open-artifacts/issues/162)).

## [0.28.4] - 2026-12-15

You can resize the Ask pane and send images alongside your message from the local Shell.

### Added

- Drag the Ask pane's edge or use the arrow keys to resize it. The Shell remembers the width across artifacts. [#160](https://github.com/openartifactsai/open-artifacts/issues/160)
- Paste, drop or choose up to four PNG, JPEG, GIF or WebP images per message, up to 20 MB each.
- The Shell, library and settings now support Brazilian Portuguese. Thanks to @gustavo-sacchi for [#161](https://github.com/openartifactsai/open-artifacts/pull/161).

### Changed

- Large pages in Design respond faster.

### Fixed

- The Ask pane now finds the owning session even when the artifact finishes loading after the Shell starts.
- This release includes the Windows Codex hook launcher fix from the npm-only 0.28.3 release.

### Integrators

- With `wake.request.attachments`, each entry in `source.requests[]` can carry an `attachments` list with image names, types and local paths. The agent also receives the paths in the message text.

## [0.28.3] - 2026-12-15

Codex hooks on Windows can now find their launcher from any working directory.

### Fixed

- The three Codex hooks resolve the launcher from the plugin directory in PowerShell and cmd.exe. [#159](https://github.com/openartifactsai/open-artifacts/issues/159)
- Chrome relaunch tests retry temporary profile removal when a late file write leaves the directory nonempty.

## [0.28.2] - 2026-12-14

Large Design canvases stay responsive while loading, and trackpad pinches keep zooming the active view.

### Changed

- **Design** loads visible and selected artboards first and shows previews of the others. Click an artboard to move it to the front of the loading queue.

### Fixed

- **Design, Whiteboard, Slides, Sheets, Docs and Motion** now handle trackpad pinches over floating controls and comment marks. The title bar stays fixed, and pinching over film annotations in Motion leaves the timeline zoom unchanged.

## [0.28.1] - 2026-12-14

Recover unsaved Docs text and keep comment marks where they were drawn.

### Changed

- **Motion** opens comment mode from the **Comments** button or the `C` shortcut.

### Fixed

- If a collaborator deletes a passage while you're typing in it, **Docs** keeps any unsaved text at the top of the page. Use **Copy** to recover it (#158).
- New comment marks stay where they were drawn when you drag the pin. In **Motion**, a comment pinned to a moment closes when the playhead leaves it.

### Integrators

- A marked comment's wake payload can include `annotation.anchor`, the original spot where the marks were drawn. See [Comment numbers and marks](docs/integrating/wake.md#comment-numbers-and-marks-n-annotation-and-picture).

## [0.28.0] - 2026-12-14

Draw marks on comments, file artifacts with your agent, and build multi-screen prototypes with shared state.

### Added

- **Comments** can carry marks in all eight editors: draw with a pen, shapes, arrows, numbered steps or text, then post with or without words. Threads have numbers; a marked comment shows a picture of the view and redraws its marks when opened. Its thumbnail draws thin strokes wider so they stay visible. Your agent receives the location, marks and available picture along with the comment.
- Agents can list library folders, create artifacts in them and move existing artifacts on this computer or on a site. A conditional move checks where the artifact is before filing it. On a site, moves or creates that change access through a shared folder are left to the owner. On this computer, artifacts an agent files in a shared folder wait there without being sent to the site (#155).
- **Design** supports multi-screen prototypes with shared state in Main and separately editable screens. Component imports can receive grouped props and child content. See [Multi-screen prototypes](docs/types/design.md#multi-screen-prototypes).

### Changed

- **Motion** shows a still, time and scene or chapter when hovering over the scene strip or scrub track.
- Slides, Docs, Whiteboard and Design System defer loading distant pictures, and slide thumbnails reuse decoded pictures. Media playback streams the requested bytes instead of loading the whole upload for each range request (#156).

### Fixed

- The daemon's home pages and Shell pages share an event stream. Pages on a plain HTTP LAN site share one too when SharedWorker can run and connect, so open pages do not exhaust the browser's connections to the host (#157).
- Desktop keeps **Re-detect** disabled while plugin scans are queued and recovers when the CLI fails to start.

### Integrators

- A daemon advertising `wake.comment.marks` can include a comment's number, target, coordinate space, marks and picture in wake messages; `ArtifactComments` accepts a thread number such as `#12`. See [Comment numbers and marks](docs/integrating/wake.md#comment-numbers-and-marks-n-annotation-and-picture).
- The `Artifact` tool lists folders with `list {scope: "folders"}`, files artifacts with `move`, and accepts `library_folder` when creating an artifact. List results include the artifact's folder. See the [agent guide](docs/agent-guide.md).

## [0.27.0] - 2026-12-12

Edit diagrams in slides and docs, draw on individual whiteboard layers, trace spreadsheet formulas, and work with Open Artifacts in OpenCode 2.

### Added

- [OpenCode 2](plugins/opencode/README.md) gets native artifact tools, `/open-artifacts` and comments that wake the session. Pages can ask OpenCode's model for text and open in OpenCode Desktop's side browser. Install `opencode-open-artifacts` from **Agent plugins** in Open Artifacts Desktop or with `open-artifacts agents install opencode`.
- **Slides** lets you label shapes, attach connectors that follow them and paste spreadsheet cells into tables. Find and replace across the deck, including speaker notes, and use **Check layout** to spot overlaps, low contrast and text off the slide. PowerPoint exports keep shape labels editable and can embed eligible fonts.
- **Docs** adds charts you can trace back to their rows, diagrams with editable labels, footnotes, toggle lists, videos and plain text export. Suggest formatting, paragraph breaks and table edits, review proposed drawings before they render, and undo an acceptance or rejection. With your permission, a model can review selected text.
- **Whiteboard** adds pages with their own views, links to pages and groups, and find and replace across the board. Draw, recolor or erase on one layer. Crayon, marker and watercolor strokes respond to pen pressure and tilt. Paste formatted tables or FigJam notes and vote on table cells.
- **Design** groups artboards into sections, finds and replaces text across pages and lets you preview **Tweaks** on one element. Add tables, remove picture backgrounds and zoom or pan while a prototype runs (#148).
- **Design System** searches passages in the brand book. Edit rich text and links, change tokens across themes, organize assets in groups and recover drafts after a file changes.
- **Sheets** agents can build pivot tables, trace a cell's inputs and dependents, copy cells with their formatting and create dropdowns that accept several choices. Save filter views from the filter bar and follow a walkthrough to the cells it describes.
- **Data** lets you link to a chart, follow a collaborator across tabs and ask about a point or a range of cells. With **Your access**, the owner's computer runs approved connector queries for viewers within the filter rules. Review who can see the results before sharing.
- **Motion** adds Watch mode, links to moments and playback speed controls. On hosts with version history, preview an earlier save and restore a film or one file while keeping the current cut in history (#152).
- **Pages** can keep state across live edits with `openArtifacts.hot`, link to a view by `#name`, supply light and dark thumbnails and appear in library searches by description.

### Changed

- The library returns you to the folder you opened. Move or trash an artifact from its title menu. Link imports and ZIP uploads remember the folder where you started (#150).
- **Share** separates addresses from invitations, shows access inherited from folders and asks you to choose comment or edit access explicitly. Copying an address no longer starts LAN sharing (#151).
- **Ask** keeps your draft and choice of session and model when you hide the pane. On the owner's computer, the page can show the active Antigravity, Codex or Claude Code session's title, model and reasoning effort.
- Motion puts playback above the picture and scene names below it on wide screens. In Open Artifacts Desktop, `⌘\` hides the sidebar along with Motion's side panel. Storyboard view, recording, keyframes, layer editing, alternate cuts and single-scene exports are [off by default](docs/types/motion.md#default-player). Saved edits still play. MOV export uses disk space for frames when available.
- [One forwarded port](docs/settings.md#from-another-computer-through-one-port) now reaches the local library, all built-in editors and Pages. The new editor addresses reset browser preferences once. Artifact files stay in place. Set `OPEN_ARTIFACTS_EDITOR_ADDRESSES=ports` to keep the old addresses (#146).

### Fixed

- Artifact names survive reopening, editing and syncing (#149). Pages reload after edits in Safari (#146), and HTML imports from claude.ai pass checksum verification after the injected runtime is removed.
- Open editors pick up changed permissions, including restrictions on built-in printing and exports. Page guests can look up only the owner and themselves. A failed send keeps the Page comment available to retry (#151, #152).
- Sheets serializes writes to the edit log and restores cells when undoing a restore that removed a sheet.
- DeepSeek Harness can update the plugin on Windows and pauses live artifact streams during desktop updates (#145, #154). **Upgrading from 0.26.3 or earlier on Windows?** Turn off `autoStart`, stop the old daemon and its type servers, update the plugin, then turn `autoStart` back on. See the [one-time upgrade steps](plugins/dsh/README.md#how-it-starts-the-daemon).
- The npm build can generate TypeScript declarations for the drawing and lighting APIs in `@openartifactsai/motion-stage`.

### Integrators

- The new `opencode` profile uses the Harness API with live and inbox feedback. Only [profiles on disk](docs/spec/profile.md) may set `sessionInfo`. The owner's local view can receive `sessionTitle`, `model` and `effort` in `ArtifactView.owner`.
- In `harness-kit`, [`embedArtifact`](docs/integrating/embedding.md) adds `home`, `onOpenBrowser`, `sidebar`, `onSidebar` and `setSidebar`. Preserve the full `onPlace` fragment for `goto(hash)` and clear it on an empty hash. Opening an outer iframe at a dashboard card requests a read-only view. For editing, load the base URL first and then call `goto`.
- The kit runs a [bundled runtime](docs/integrating/runtime.md) from a versioned copy so the package manager can replace the plugin while the daemon runs.
- [Sheets agent calls](artifact-types/sheets/reference/core.md) now use `setNamedRange` and `deleteNamedRange` for names, `setProtection` for protection, and `saveAsDefaults`, `removeDefaults`, `resetToDefaults` and `setLimits` for model inputs.

## [0.26.3] - 2026-12-09

Export Motion films faster, see where whiteboard exports are saved, and edit or delete comments from their menus.

### Changed

- Motion renders audio alongside video frames and skips reading the effects canvas when it is blank. In two 1080p30 benchmarks, export time fell from 189 to 57 seconds and from 133 to 33 seconds.
- Whiteboard shows when an export is in progress and displays the full file path when the host saves it (#142).

### Fixed

- **Edit** and **Delete thread** respond to clicks in comment menus across the editors (#141).
- Artifact pages show hook-based sessions such as WorkBuddy as working or idle while they are active. On Windows, agent hooks no longer print an error from Git Bash's process command (#144).

### Integrators

- Artifact presence now uses hook activity for sessions without an adapter. For harnesses with hooks and no nudge, it reports the session as idle between turns until the owner timeout. See [Wake](docs/integrating/wake.md).

## [0.26.2] - 2026-12-09

Install Open Artifacts in Kimi Work and MiniMax Code, copy decks, design systems and pages shared on claude.ai, import a Motion film's source ZIP, and keep the Claude Code comments monitor out of sessions that never use the skill.

### Added

- Kimi Work (macOS) and MiniMax Code plugins. `open-artifacts agents install kimi` registers the plugin in Kimi Work's Personal plugins, where you install or update it with one click; `open-artifacts agents install minimax` copies it into MiniMax Code's plugins folder. Open Artifacts Desktop's **Agent plugins** page installs and updates both, and `open-artifacts-plugins.zip` carries them for installing by hand. See [Install and upgrade](plugins/README.md#install-and-upgrade).
- Import from link copies a slide deck, a design system or a page shared on claude.ai, as a slides, design-system or page artifact. A doc, spreadsheet, whiteboard or dashboard shared there is refused with how to bring it over instead. See [Sharing](docs/sharing.md).
- A Motion film's source ZIP (this type's own **Share → Export → Code**, or Motion's export on claude.ai) imports as a Motion film, with `open-artifacts import <file.zip>` or from your agent. See [Import a film's source ZIP](docs/types/motion.md#import-a-films-source-zip).

### Changed

- The Claude Code plugin's comments monitor starts the first time a session uses the `/open-artifacts` skill, instead of in every interactive session (#140). Claude Code counts a running monitor as background work, so `/goal` kept deferring and Orca automations kept waiting in sessions that never used Open Artifacts. A session without the monitor still gets comments while Claude works and with your next message; in a session that used the skill, stop the monitor from Claude Code's task list. See [Send to agent](plugins/claude-code/README.md#send-to-agent).

### Integrators

- New shipped harness profiles `kimi` and `minimax`, and a hook dialect `kimi`: `Stop` answers with `hookSpecificOutput.permissionDecision: "deny"`, and a `Stop` whose input says `stop_hook_active: true` only registers the session. See [Built-in profiles](docs/spec/profile.md).
- The stdio bridge takes `--no-workspace` (or `OPEN_ARTIFACTS_NO_WORKSPACE=1`) for an app that starts one MCP server for every session: it names no workspace, and each call goes to the session the hooks registered. See [Level 1: MCP](docs/integrating.md#level-1-mcp).

## [0.26.1] - 2026-12-08

Install Open Artifacts in WorkBuddy and Doubao Work, update older plugins together from Desktop, and sign in to Cloudflare-hosted sites.

### Added

- WorkBuddy and Doubao Work plugins. The CLI and Desktop can install and update them. Doubao Work uses the Doubao Dev CLI (`dbx`) and also offers a ZIP for manual installation. See [Install and upgrade](plugins/README.md#install-and-upgrade).
- Desktop's **Agent plugins** page can update older plugins in one queue with **Update all**. A failure in one update leaves the other updates running.

### Changed

- The Share panel opens with all site cards collapsed. Open a card to see its status and confirm sharing when signed in.
- Artifact type instructions keep common steps up front and point agents to reference files for specialized work.
- Installing, updating, or uninstalling the Orca plugin opens a closed Orca in the background first, instead of stopping until you open it. See [Install and upgrade](plugins/README.md#install-and-upgrade).

### Fixed

- OIDC, GitHub, and Cloudflare Access sign-in work on Cloudflare-hosted sites. Rejected Cloudflare Access assertions are logged with their reason.
- Trackpad pinch zoom works in Safari on whiteboards and responds more closely to finger movement in Chrome on design canvases. Touch pinches in Safari on iPad zoom design and slide canvases once per gesture.
- Artifacts shared only inside folders report a link to their place in the folder. Sharing also works when the service's newest viewer is older than the installed runtime. Re-sharing a restored link whose files were removed uploads them again to the same link.
- Runtime downloads accept compressed registry responses, including from npmmirror.

### Integrators

- `HarnessProfile.entry` accepts `cli` for a skill whose launcher runs `open-artifacts`. The shipped `doubao` profile uses this entry, and `workbuddy` uses MCP and Claude Code-style hooks. Both use inbox feedback. See [Built-in profiles](docs/spec/profile.md).
- Local and hosted MCP clients can read an artifact type's supplemental files with `Artifact {action: "read", type_url, path: "reference/<file>"}`. See the [agent guide](docs/agent-guide.md).

## [0.26.0] - 2026-12-08

Feedback from a page can reach an MCP client as events (Beta), and the move to the new home holds up when two programs start at once.

### Added

- Feedback as MCP events (Beta): what a person sends to the agent from an artifact's page ("Send to agent" on a comment, an edit request, the Ask pane) can reach an MCP client as an `artifact.feedback` event as soon as it is sent, instead of in the result of the agent's next tool call. It uses the MCP Events extension (`io.modelcontextprotocol/events`) on MCP revision `2026-07-28`; clients that never use that revision see no change. See [MCP events](docs/integrating/mcp-events.md).
- The daemon's `/mcp` answers revision `2026-07-28` for a client that asks for it, with `events/poll` and `events/stream` (push). Feedback goes to the session the artifact belongs to, and a client that comes back with its cursor gets the events it missed, each with the same `eventId`.
- `open-artifacts mcp --events` (or `OPEN_ARTIFACTS_EVENTS=1`) turns events on for the stdio bridge. It relays `events/stream` as notifications and opens the stream again with the last cursor when the daemon restarts.
- Self-hosted sites (Node and Cloudflare): `OA_MCP_EVENTS` turns events on. It is off unless set; `1` offers poll and push, and webhooks (signed with Standard Webhooks) only when `webhook` is named. A connection gets feedback on the artifacts it read or wrote. The Docker Compose set-up passes `OA_MCP_EVENTS` through from `.env`.

### Fixed

- Security: the private-address check judges an IPv6 literal by its bytes, so an IPv4-mapped address written in hexadecimal no longer passes as public. The client metadata fetch of a self-hosted site uses the same check. Webhook requests on Node connect only to an address that was checked, so a name that later resolves to a private address cannot be reached.
- Moving the home from `~/.agents/open-artifact` to `~/.agents/open-artifacts`: when another program is moving it at the same time (on Windows in particular), startup retries briefly and picks up the new path instead of falling back to the old one, and recognizes the same home when the rename lands in between. When the old home is a symbolic link (macOS and Linux), the link is kept and a link to the same library is made at the new path.

### Integrators

- The MCP Events extension on revision `2026-07-28` (`server/discover`, `events/list`, `events/poll`, `events/stream`, `events/subscribe`, `events/unsubscribe`, webhooks) is a new way to take feedback, next to tool results, hooks, `wait`, `wake.deliver` and Links. An app that already has a Harness API adapter needs none of it. See [MCP events](docs/integrating/mcp-events.md).
- `wake/state` can report `via: "events"` (`WakeVia`): an MCP client of the owner session had an `events/stream` open and took the wake at once.
- The stdio bridge takes `--events` (`OPEN_ARTIFACTS_EVENTS=1`). Without it, it answers `server/discover` and `events/*` with `-32601`, so a client that speaks both revisions falls back to `initialize`. On revision `2026-07-28` there is no `Mcp-Session-Id`, so the bridge cannot relay MCP sampling for that client.
- `harness-kit`'s home migration retries a contended move and keeps a legacy symbolic link pointing to its library; nothing an app calls changed.

## [0.25.4] - 2026-12-07

Tell a paired Orca server from the Orca app, and name each PowerPoint export once.

### Fixed

- Orca plugin: the sidebar panel no longer lists this computer's artifacts for a workspace on a paired Orca server, even when a local workspace has the same name and branch; it says the workspace runs on another computer. The panel also reloads when another workspace comes to the front.
- On an Orca server that has a screen of its own (a desktop reached over remote desktop or VNC), agents in Orca's terminals get their pages as tabs in the paired desktop's Orca instead of the server's own browser, and `orca.wakeIdleAgents` `auto` wakes them when they are idle. The daemon asks `orca status` which Orca it is. `OPEN_ARTIFACTS_BROWSER` and `orca.wakeIdleAgents` `on`/`off` still decide when set.
- When another agent starts in an Orca terminal, the wake line meant for the agent that ran there before is no longer typed into it. That session's messages stay in its inbox for its next turn.
- Share → Export lists each PowerPoint kind once (Current fonts, Basic fonts, Slides as pictures), each with its own description. The Download menu keeps the full names.

### Changed

- The Codex plugin's README says which Codex CLI versions run the hooks of this plugin format (0.176 and later; 0.174 and earlier skip them, and comments reach an idle thread through `codex queue`).

### Integrators

- An export format's variant in `ChromeFormat.variants` can carry a `description` (at most 160 characters), shown on that variant's row in place of the format's. A variant's `label` is shown after the format's name, so it should leave that name out.

## [0.25.3] - 2026-12-07

Read agent replies in the Ask pane and pick up the conversation after reloading the artifact.

### Added

- The Ask pane shows replies from the agent alongside your requests and keeps the conversation when you reload the page. It also shows whether the agent is available to take a new request.

### Fixed

- Each sent request and its reply appears once in the Ask pane, including after a reload.

### Integrators

- Ask-pane `ArtifactRequest` records can include `text`, `reply`, and `repliedAt`. Agents can reply through `ArtifactComments` with the `ask_…` request ID as `thread_id`, or through a `Stop` hook that forwards the final response. See [the agent guide](docs/agent-guide.md).

## [0.25.2] - 2026-12-06

Open artifacts and wake agents on remote Orca servers, and see runtime updates as soon as the library finds them.

### Added

- Agents running on a remote Orca server open artifact pages in tabs on the paired Orca desktop. The Orca panel identifies remote workspaces and links to setup instructions. See [the Orca guide](plugins/orca/README.md#remote-orca-servers-ssh-and-wsl).
- When an artifact sends a message to an idle agent on a remote Orca server, the daemon can wake the agent in its terminal. The `orca.wakeIdleAgents` and `orca.wakeLine` settings control when it does so and what it types. See [Settings](docs/settings.md#your-file).

### Changed

- Desktop uses orange for **Update** and **Migrate** on the Agent plugins page, matching the badges beside those actions.

### Fixed

- **Settings → About → Check for updates** refreshes the library's update offer immediately. The library also checks when its last check is more than a day old and refreshes its status when the tab comes back into view.

## [0.25.1] - 2026-12-06

Install and update the plugin in every agent app from one place, and run Open Artifacts Desktop on Windows.

### Added

- `open-artifacts agents` finds the agent apps on this computer, shows which Open Artifacts plugin version each has, and installs, updates, repairs, or removes the plugin in Claude Code, Codex, Copilot CLI, Grok Build, Cursor, Antigravity, and DeepSeek Harness. For Hermes, Devin, Pi, OMP, Orca, and ZCode it prepares the plugin and gives the steps. `agents skill` installs the skill for any other agent, globally or in a project. See [Install and upgrade](plugins/README.md#install-and-upgrade).
- Desktop has an **Agent plugins** page in the sidebar that does the same with one click per app. Each row shows its state, progress, and result, and the page offers updates when a new version arrives. See [Settings](docs/settings.md).
- Open Artifacts Desktop for Windows (x64): an installer that adds Start menu and desktop shortcuts, and a portable ZIP. Both come from each Desktop release and are not code signed yet, so SmartScreen asks before the first start. On Windows the menus have access keys and the usual shortcuts, and About is in the **Help** menu.
- `artifact`, `data`, and `comments` on the command line take their JSON from `--file <path>` or `-` (stdin), for shells that drop the quotes of an argument (Windows PowerShell 5.1, cmd). See [the agent guide](docs/agent-guide.md#b-cli-fallback-any-agent-without-mcp-tools).

### Changed

- Each agent plugin is published to a repository of its own on release, and the install guides install from those repositories.
- Library folders' cards and rows are the same size as an artifact's.

### Fixed

- A share that the share service took down and later restored is live again at its old link. Sharing it again sends a new revision of that share instead of making a new link.
- Links on Desktop's library page that open a new window (a folder share's **Open**, a site's sign-in and account pages, release notes) open in the system browser.
- On Windows, a Desktop tab opened while the window was minimized or covered no longer stays blank. The agents command finds npm's `.cmd` commands and reads environment variables in any case.

### Integrators

- On Windows, `stopDaemon` in `harness-kit` (and so a daemon restart or replacement) waits until the old daemon's port is free, so the new daemon listens on the same port.

## [0.25.0] - 2026-12-05

Organize artifacts in library folders, share a whole folder with one link, and edit documents with a redesigned toolbar and history panel.

### Added

- Create nested library folders, move artifacts by dragging or using **Move to**, and start new artifacts inside a folder. Desktop can pin folders to the sidebar. A folder can follow a project and suggest or file its new artifacts. See [The library page and its folders](docs/library.md).
- Share a library folder to a site that supports folders. Give it a description and a home page, send snapshots or publish to a live site, and share one link to the folder's contents. The confirmation shows what will be sent and who can open it. The library shows progress and unsent changes, and lets you leave individual artifacts out of the share.
- **Settings → Sharing** lists this network, the official site, and sites you add. Choose a default site, sign in, and filter shared artifacts by site. The Share panel groups each site's snapshot and live options in one card and can switch between them where the site supports both. The CLI adds `site`, `share --site`, and `folder` commands. See [Sharing](docs/sharing.md).

### Changed

- Docs puts editing controls and **Ask Agent** in a bottom toolbar and keeps tabs, mode, and zoom above the page. The title menu holds document actions, and the Shell shows who has the doc open. The **Comments** button opens the comment list. **History** groups versions by author and day, and **Files** shows images used in the doc.
- Self-hosted sites use the same library and settings page as the local runtime. A shared live folder can open its home page with the folder tree alongside it, and site owners can require sign-in for links or limit which kinds of people can be added to a share.
- **Import from link** is in the library's **New** menu and Desktop's tab bar **+** menu. Desktop also offers **New** at the top level of the library.

### Fixed

- Snapshot auto-updates send title changes even when the artifact's files stay the same. **Edit details** waits for a document to save its title and keeps the typed name available if saving fails.
- Shared folders send membership changes after an upload already in progress, so an artifact moved to the trash is removed from the shared folder.
- Library and settings dialogs keep keyboard focus and give it back when closed. Search and editing controls leave Enter and Escape to the input method while it is composing text.
- HTML pages restore scroll and focus on reload when the URL fragment contains a literal percent sign. Pages from untrusted sources have restricted external link handling.

### Removed

- The HTML page toolbar's **Translate** action is temporarily hidden.

### Integrators

- Daemon clients can use `sites.*`, `shares.*`, and `folders.*`, listen for folder progress events, and pass `library_folder` when creating an artifact. Sharing settings now live under `sharing.*`, with legacy keys still read. See the [Harness API](docs/spec/harness-api.md).
- Sites can advertise capabilities at `/.well-known/open-artifacts`. Linked computers use the new `share` approval scope to manage their owner's shares and publish folders. Older device approvals can reconnect to gain that scope. See [Site discovery](docs/spec/site-discovery.md) and the [link guide](docs/connecting-agents.md).
- Pages can acknowledge a Shell `rename` request with `chrome_rename` and set `comments.listOnly` to make the Shell button toggle the list directly. See the [embed protocol](docs/spec/embed.md).

## [0.24.0] - 2026-12-05

Import shared artifacts from a link, edit their cover images, and translate or print HTML pages.

### Added

- Import an Open Artifacts share that allows copying, or a public Claude design canvas, from the library's **Import from link** dialog, `open-artifacts import`, or the `Artifact` tool. Paste or drop a link onto the library to fill the dialog. If the Claude copy is missing an upload, the import lists what it left out. Claude document links show how to export and import the document's tabs.
- **Edit details** in the Share panel lets you rename an artifact and choose its thumbnail. Upload or paste a PNG or JPEG, capture the current view, or restore the original thumbnail. The chosen image appears in the library and share previews.
- HTML pages can offer **Translate** in the toolbar when the browser supports translation into the viewer's language. **Export > PDF** prints pages that declare no export of their own.

### Changed

- The daemon, Desktop, DeepSeek Harness, and Antigravity use the same library and settings page. The **Artifacts** and **Settings** tabs sit below the title. The daemon's **New** menu lists the artifact types it can create.
- The library shows release notes for the installed runtime and available updates.
- The HTML page snapshot action can report the page's outline and flag script errors, horizontal overflow, or clipped text. Comments sent to the agent contain the person's words.

### Fixed

- Reloading an HTML page after a file change restores scroll positions, focus, and text selection, and replays typing that happened during the reload. The frame also reports links, forms, and files it cannot open, and supports **Alt+C** for comment mode while the page has focus.
- Long comment author names wrap. If resolving or reopening a thread fails, the notice identifies which action failed.

### Integrators

- `Artifact` with `action: "import"` and the daemon's `artifacts.import` route accept share links and public Claude design canvases. The library page exposes `PageApi.importLink` for hosts that support importing.
- Standalone Shell hosts can use `setDetailsHost` to provide rename, thumbnail storage, and current-view capture. Pages that own their title can receive the `rename` chrome command. The daemon exposes `artifacts.thumbnail.pick` and `artifacts.thumbnail.view` for library-backed Shells.
- The Shell and HTML page frame exchange translation requests and status over the embed protocol. `WakeThread.pageContext` and the HTML page review hook's `handoffNote` have been removed.

## [0.23.0] - 2026-12-04

Open Artifact is now Open Artifacts: new npm names, command, plugins, repository and website, and everything made or installed before keeps working.

### Changed

- The project is renamed Open Artifacts. The npm packages are `@openartifactsai/cli`, the `@openartifactsai/*` libraries, `dsh-open-artifacts`, `pi-open-artifacts` and `omp-open-artifacts`; the command is `open-artifacts`; the skill and every agent plugin are named `open-artifacts`; the variables are `OPEN_ARTIFACTS_*`. The repository is [openartifactsai/open-artifacts](https://github.com/openartifactsai/open-artifacts) (the old address redirects), the website is [open-artifacts.ai](https://open-artifacts.ai), and Desktop is Open Artifacts. Shared pages stay on openartifacts.net.
- Plugins installed as `open-artifact` keep working, and their runtime updates itself as before: to 0.23.0 under the old name (`@open-artifact/cli`, the same code), then from `@openartifactsai/cli`. Switch to the `open-artifacts` plugin once, as each app's guide says under "Switching from the `open-artifact` plugin"; the command line moves with `npm uninstall -g @open-artifact/cli && npm install -g @openartifactsai/cli`. The old npm names are deprecated, each naming its new package.
- The default `share.endpoint` is `https://open-artifacts.ai`. A share made before keeps its endpoint, and a sign-in kept for `https://openartifact.net` or `https://app.openartifact.net` is used for the new address.

### Fixed

- Names from before the rename still work: the home `~/.agents/open-artifact` moves to `~/.agents/open-artifacts` the first time a 0.23 program starts (a link is left at the old place); `~/OpenArtifact` stays the Open Artifacts folder while `~/OpenArtifacts` is missing; `OPEN_ARTIFACT_*` variables, a project's `.agents/open-artifact/settings.json`, the machine policy file, `open-artifact://` links, `artifact-type.json`'s `openArtifact` fields, `window.openArtifact` in pages, and files and clipboards written before are read as before. See [Names from before 0.23](docs/settings.md#names-from-before-023).
- A 0.22 daemon still running when a plugin updates is found and replaced, instead of a second daemon starting beside it.
- Desktop 0.19 updates in place to Open Artifacts and keeps its settings, sign-ins, installed artifact apps and `open-artifact://` links.
- On Windows, a headless Chrome started from a process run as administrator (which starts itself again without the elevation) is reached and closed: snapshots, a doc's PDF export and Motion stills no longer fail with "Chrome did not start" or leave a browser running.
- The Share panel stays under its button when the Share tab is taller than the window, and its content scrolls.
- Requests an artifact sends in the same millisecond keep the order they were sent in.

### Integrators

- The new names: `@openartifactsai/harness-kit` and `@openartifactsai/protocol`; the HTTP paths `/api/open-artifacts.*` and `/__open-artifacts/*`; the headers `X-Open-Artifacts-*`; the Harness API subprotocol `open-artifacts-harness`; the wake `source.kind` `open-artifacts.event`; the postMessage envelope key `openArtifacts`; `open-artifacts://` links and `ui://open-artifacts/` MCP resources; `artifact-type.json`'s `openArtifacts` and `engines.openArtifacts`.
- The old names are still received everywhere. Toward a peer that may be older (a type server, a self-hosted remote, the daemon), the new path is asked first and the old one after a 404; postMessage carries both envelope keys; an adapter connected by `open-artifact-harness` gets `open-artifact.event` wakes and `open-artifact://` links. `@openartifactsai/protocol/legacy-wire` lists them. Nothing you use is removed in this release.

## [0.22.0] - 2026-12-04

Share an artifact to the web as a read-only link, and start new sessions in Paseo and Orca agents.

### Added

- Share an artifact to the web: "Anyone with the link" in the Shell's Share panel, or `open-artifact account login` and `open-artifact share <id>` from the command line. A share is a read-only snapshot at a link on openartifact.net that anyone can open, view and copy (copying can be turned off). You can update it by hand or automatically (at most once a minute), stop it, and list your shares; the library marks shared artifacts. Agents cannot share: only the person can.
- A page shared by link shows the Shell's snapshot view: a home icon, the title, whose menu says when it was updated and holds the page's own actions, and "Read-only".
- An artifact no session owns can start a new session in an agent that Paseo or Orca hosts, with the models and efforts that app lists. Antigravity offers its own model list.
- The library page shows the installed version beside its title and opens the release notes from it; Desktop's library page shows the version and release notes too.
- A site's library has a search box and a Filter menu (type, last edited, shared, pinned).
- `OA_PAGE_CDN_ORIGINS` lets a site's page artifacts load scripts, styles and fonts from the https origins it lists, without opening the network to every origin.

### Fixed

- A site's `return_to` after sign-in and sign-out can no longer lead to another host through dot segments in the path.

### Integrators

- `ShellBoot.snapshot` (`ShellSnapshot`: a home link and when the snapshot was updated) turns the Shell's bar into the snapshot view for a page that mounts the Shell over a read-only snapshot. The page sets the title menu's rows (links, actions, separators) and an optional main action with `setSnapshotActions`. See [Embedding](docs/integrating/embedding.md#a-read-only-snapshot-for-anyone-with-a-link).
- A harness profile's `start` can name `modelsFrom`, a loopback URL where the running app lists its models; the shipped Antigravity profile uses it.
- The protocol has the share service's types (its API, the daemon's `webshare.*` routes and views, the share settings and error codes). The default `share.endpoint` is `https://openartifact.net`.

## [0.21.2] - 2026-12-03

Hand artifacts to another agent session and open Design at the intended zoom.

### Added

- The Shell can hand an artifact to a live or recent agent session, or start a new one in a supported app. Choose a model and reasoning effort when the app offers them. Pending requests and comments follow the artifact to its new owner.

### Changed

- Newly written artifacts can open automatically, and the Shell remembers Ask pane preferences.

### Fixed

- A multi-page Design opens fitted to its launch page. Prototype and artboard links keep the linked artboard in view.
- The Orca plugin reports agent status changes that occur while a session connects.

### Integrators

- Harness adapters can advertise `caps.sessions.start` and `caps.sessions.models` and answer `session.start` and `session.models`. Harness Kit exposes callbacks for both. Trusted profiles can also define a `start` command. DSH supports starting sessions through its adapter, and the shipped Antigravity profile uses a start command.
- The local harness listing can include recent sessions and available session starters. `artifacts.assign` and `artifacts.start` accept `move: true` to transfer ownership and pending messages.

## [0.21.1] - 2026-12-03

Follow individual agent requests through completion, play Design prototypes one screen at a time, and use Open Artifact from Grok Build or local Devin sessions.

### Added

- Design's Prototype view opens one screen at a time. Follow links between screens, fill the canvas with the current screen, or return to the previous canvas position.
- The Grok Build CLI and local Devin agents (CLI and Desktop) can open artifacts and receive comments through their plugins.

### Changed

- Design's tools now sit at the bottom of the canvas. Artboard titles offer playback on the canvas or in full screen, export of individual artboards, and export of selected artboards together as a PDF.

### Fixed

- Whiteboard and the Shell's Ask pane track each request by ID, so another request finishing cannot mark yours done. Requests and comments waiting for an agent follow the artifact when it changes owners. Hosted pages receive status updates when the owner's agent takes or finishes a request.
- The type server's command-line entry point is executable again.

### Integrators

- `artifacts.ask` and `agent.send` return a request ID. Clients can subscribe to `request/state` and read per-request states from artifact presence after reconnecting. Hosts can negotiate `features.requests` to receive updates over `link.requests`.
- The new `grok` and `devin` harness profiles support their respective hook formats. The Devin integration uses `DEVIN_PROJECT_DIR` to locate the workspace.

## [0.21.0] - 2026-12-03

Edit Motion films on a timeline, follow an agent around a canvas, and open artifacts directly from Orca terminals.

### Added

- Motion adds a filmstrip timeline for trimming and arranging scenes, scene transitions, multitrack audio, titles, media overlays, and captions with SRT and VTT import and export. A film can keep several versions and aspect ratios. The new `upgrade` command can preview a migration and preserves a version of the original film.
- The Orca plugin opens artifacts in browser tabs, lists them in the workspace panel, and delivers page messages to the agent that owns the artifact. Orca and Antigravity plugins are available from dedicated repositories. Agents that load skills can install the prebuilt skill and daemon with `npx skills add openartifactsai/open-artifacts-skills -g`.
- In Design, an agent can bring an artboard, page, area, or passage of text into view for people following along. Whiteboard can follow new work, point to additions outside the viewport, and zoom to a box. Text sizes on the board can be set in pixels.
- Docs adds captioned figures, font and paragraph controls, table borders and alignment, and links to headings. Tables have handles to resize columns together or add a row or column. History shows the suggestions present at a selected revision.
- Sheets adds formula columns to connected tables, time-entry shortcuts, access to named versions beyond the loaded history, and playback controls for its walkthrough.

### Changed

- Locally served designs accept individual assets up to 200 MB and projects up to 1 GB. Design and Whiteboard can shrink large videos on import. Full-length Design exports expand scrollable content and wait for images.
- Motion can export MOV files beyond the previous 50 MB limit. Video export can fall back to 720p when the browser cannot encode 1080p.
- An empty dashboard lists imported files and their status. Build sends the chosen format and files together and shows whether the request reached an agent.

### Fixed

- Docs preserves writes from command-line scripts while the document is open. The editor picks them up, and exports include them.
- Slides followers see the slide the presenter is showing. Starting a presentation ends following, and slides can take over the whole screen in Desktop.
- Embedded MCP App views fill their available height. After an artifact switch, the toolbar, comment delivery, and browser link follow the artifact on screen.
- The library keeps the latest trash listing when a move or undo overlaps a refresh. Desktop development and test runs place new artifacts in their own workspace, and take-over prompts explain when an agent is connected to a different home.

### Integrators

- Hosts that start an idle agent themselves can answer `wake.deliver` with `held`. The daemon keeps the message in the inbox and skips the profile nudge. Harness Kit falls back to `failed` on daemons without `wake.held`. The MCP command accepts `--session-env <VAR>` to read a terminal's session ID.
- Runtime contract 1.7.0 adds `shows` to agent status for Design navigation requests. Contract 1.8.0 adds `assets.maxBytes` so editors can read the host's upload limit.

## [0.20.0] - 2026-12-02

Present slides in a separate window, annotate dashboard versions, and keep Design comments attached as layouts change.

### Added

- Slides can present full screen, in the current window, or in a separate window. The separate window shows the deck while the editor shows the controls, slide count, timer, and optional speaker notes.
- Dashboard editors can add, edit, or clear a note on a version in History. A noted version is preserved as a snapshot and retained ahead of unnoted versions. `open-artifact history` includes the notes in its text and JSON output.
- Slides supports keyboard navigation in comment mode and actions on slide thumbnails. Editor menus respond to their displayed shortcuts while open, and screen readers announce the shortcuts by name.

### Changed

- Slides brings Add slide and View to the slide rail and groups Present, properties, and zoom above the stage. Motion updates its stage layout, toolbar, and volume control.
- Design area comments include a summary of the elements and text inside the selected region to give the agent context for a reply.

### Fixed

- Design keeps comment pins and highlights on their selected list rows and regions as layouts reflow. Overview thumbnails refresh when their imported components change, including through nested imports.
- Docs preserves unsaved edits when the daemon restarts and offers a reload to replay them. Dropdown creation reports failures and offers a retry, and checked follow-up replies reach the agent even without a typed mention.
- Slides identifies slides that changed before unsaved edits are restored and offers to keep the newer version. If an agent repair request cannot be sent, the editor shows it in a copyable field.
- Dashboard calculations can omit inputs when they read no data. Design System and Slides retry transient file-read failures during loading, and editors show clearer feedback for failed operations and invalid field values.
- Windows can start the Hermes bridge through npm command shims and close its child processes cleanly. Comment writes recover from temporary file locks, folder events avoid unnecessary refreshes, and requested download names are handled consistently across platforms.

### Integrators

- The comments tool accepts full thread IDs and unique prefixes of at least three characters for reads, replies, resolves, and reopens. Comment mutations reject missing or ambiguous threads before dispatch. `@open-artifact/protocol` exports the shared thread lookup.
- Runtime capability contract 1.6.0 adds `history.note` for dashboard version notes.

## [0.19.3] - 2026-12-01

Fix Windows command lines and imports, restore Sheets editing operations, and make archives, connections and model calls more reliable.

### Fixed

- Windows command lines exit without crashing while connections close. Updating or removing an open artifact type waits for its server to stop before changing its folder; PDF imports into Docs use the correct character-map path. The website and Desktop development launchers can start npm on Windows, and saved plugin paths use forward slashes.
- Sheets' toolbar inserts checkboxes, dropdowns and dates again, and accepting an agent's number format works. Pasting cells from another program preserves supported rich text and web links; rows inserted into a filtered table receive the filter's single values so they remain visible. Imported figures without a percent sign keep their numeric value in percent columns.
- ZIP and Word imports handle damaged or truncated local headers as refusals, enforce size limits for stored entries, and distinguish an archive's end record from signatures inside its comment. Archives with trailing newlines or padding remain readable.
- WebSocket connections enforce the size limit across fragmented messages, reject invalid continuation and control frames, and stop reading after closing. Connector calls recover from concurrent session expiry, report interrupted event streams, preserve the longest timeout for an infinite deadline, and avoid signalling a stopped stdio process.
- Model calls recheck hourly limits after waiting in a queue; a new call after an identical cancelled call gets its own answer. Finished calls clear their timers, and command-line model cleanup never signals a process id after its command has exited. Stream readers preserve split CRLF endings and UTF-8 characters and cancel unread responses when a call ends early.
- Pages can retry a failed room identity request, and broker calls remove timers and abort listeners when they settle. Page connectors load correctly from the unbundled frame client. Malformed escape sequences in artifact URLs are refused, and expired embedded views stop receiving events.
- Hosted sign-in rejects malformed token audiences and time claims. Cloudflare Access key requests time out after ten seconds and handle failed responses. Deeply nested data is refused without overflowing the stack, and relative dates and date chips retain the requested language and valid locale or time zone.

### Integrators

- The Harness protocol remains version 1 with unchanged message shapes. Harness and connector clients share pending-call cleanup and stream decoding; the kit's test WebSocket server follows the daemon's frame validation. `@open-artifact/protocol` adds `stream` and `pending` entry points, and the server SDK exposes child-process shutdown helpers and optional per-file ZIP checks.

## [0.19.2] - 2026-12-01

Download exports on the device using the browser, protect shared connections, and zoom canvases with the mouse wheel.

### Added

- Design, Whiteboard and Slides' Canvas view offer a Scroll to zoom choice, shared across the three in this browser. When enabled, a plain wheel zooms at the pointer; right-button, middle-button and Space drags pan. The choice is off by default, and content with its own scroll area keeps scrolling.

### Changed

- A wheel notch in Slides' Canvas view changes zoom by at most 1.25 times, matching Whiteboard's gentler zoom steps.

### Fixed

- Exports download in the browser when the owner's browser is on another device, the daemon has no screen, or the Shell is reached through a non-loopback address. This keeps exported files accessible when using a forwarded port, proxy or container. Agent app views keep their existing save behavior; `OPEN_ARTIFACT_DOWNLOADS=browser` or `folder` explicitly selects the destination.
- Anonymous viewers cannot overwrite another viewer's shared presence, and a viewer cannot replace another viewer's event stream by reusing its client id. A page can still replace its own stream when reconnecting.
- Docker builds and staged deployments include the frame-host client assets needed by page artifacts. Hosting guides and the Docker environment example use the correct OIDC callback path, `/auth/oidc:<id>/callback`.

### Integrators

- Optional `ShellBoot.computer` describes the serving computer and an explicit export destination so the owner's Shell can select browser downloads when needed. Embedded app views retain folder saves and `saved_file` notifications unless the destination is explicitly overridden. The Harness protocol version remains 1.

## [0.19.1] - 2026-11-30

Show the shared library in Antigravity and restore artifact thumbnails on the daemon home page.

### Changed

- Antigravity's sidebar and side pane show the same library page as the DSH plugin and Open Artifact Desktop, with type tiles, artifact cards, thumbnails, search, filters and runtime updates. Cards open artifacts in the same view with a Library button to return; type tiles create and open an untitled artifact.

### Fixed

- The daemon home page displays saved artifact thumbnails using their Library API URLs and refreshes them when their content changes.

## [0.19.0] - 2026-11-30

Let pages and Sheets use AI models, call connectors with permission, and show when an agent is working on each artifact.

### Added

- Pages can ask a model for text, optionally with image input, using `use("sample")`, and built-in editors gain the same capability, including Sheets' model-backed features. Sources include personal API keys for OpenAI-, Anthropic- and Gemini-compatible endpoints, an agent app's model through its adapter or MCP sampling, and the installed Claude Code, Copilot, Cursor or Codex command line. Hosted pages can use the viewer's own key directly from the browser.
- Settings → Models manages sources, model choices, effort and call limits. A page's consent dialog offers permission for that artifact, its type or all artifacts; its AI models panel shows usage, recent calls and controls to change or revoke permission. The Shell marks model use and explains calls allowed by an existing grant.
- Pages can call declared connector tools with `use("mcp")`, including connectors lent by an agent app as `host:<name>`. Each connector needs permission, and a call to a tool not marked read-only asks for confirmation with its full arguments.
- Antigravity can open the Open Artifact library from its left sidebar or side-pane menu. The home library checks the runtime version and offers an update banner.
- Hosted artifact domains can put a fixed suffix after `{id}` in their first label, such as `https://{id}-oa.example.com`, so a Cloudflare route can serve artifacts without taking over other services on the zone.

### Changed

- The Shell, library and editors show an agent at work only on artifacts involved in its current turn: an artifact tool names it, the agent reports opening or writing it, or the session takes its request or comment. A turn about something else leaves the session's other artifacts idle. Pages begin polling agent status only after asking the agent.
- Artifact file listings return up to 400 files per page with `total_files` and `next_cursor`; `cursor` and `limit` read subsequent pages. Preview instructions prefer the agent app's built-in browser, and harness rules arrive in agent instructions.
- Slides have rounded corners and theme-aware stage shadows. Motion's action bar is streamlined. The website demos include flowing Whiteboard arrows and a Docs table of contents, and its install picker includes OMP and Hermes Agent.
- `npm run desktop -- --shared-home` opens the person's real library with the existing daemon. Incomplete runtime bundles now fail their build with a missing-file report; pull requests and pushes to main are built, typechecked and unit-tested on Node 24.

### Fixed

- Link messages continue after an artifact is permanently deleted, including messages whose numbers fall behind the stream's cursor. Remote MCP apps and Links can retry a refresh token for one minute without losing their sign-in. OAuth loopback redirect addresses can use a different port while retaining their registered host, path and query.
- Artifact publishing rejects quoted and control-character paths and malformed file-list entries before writing, preventing missing content from being mistaken for a deletion. Link sync and page reads retain support for existing quoted filenames. File reads handle atomic saves, and a page's next read sees the hash of the file it just published.
- Duplicating artifacts works under Windows user folders with non-ASCII names. Docs captures comment text when Comment is pressed and refuses a comment whose text was deleted. Data's file editor locks immediately on Save, including while a loader is running.
- Every connector call waiting behind one confirmation resumes once it is answered. Model usage lists calls by the time they were made, the AI models panel scrolls within its window, and command-line model calls stop helper processes left by their children. Input-method listener cleanup works on Node 22 and 24.

### Integrators

- Optional Harness features `sample.create` and `mcp.proxy` let adapters answer model rounds and lend MCP servers. Adapter capabilities declare support; model rounds support `sample.delta` and `sample.cancel`, and connector calls support `mcp.listTools`, `mcp.callTool` and `mcp.cancel`. The stdio bridge forwards them, and `harness-kit` provides the corresponding handlers.
- Shipped Claude Code, Copilot, Cursor and Codex profiles declare `generate` commands and model-selection options. Commands come only from shipped or user-owned profile files. The runtime capability contract is 1.5.0; Shell embed events add `model_use` and `model_notice`, and doctor reports each app's model source.
- Library `owner.working` and Type API agent presence identify work on that artifact in the current turn. Report a session's running state and the artifacts it opens or writes so pages can follow the work. The Harness protocol version remains 1.

## [0.18.0] - 2026-11-27

Draw and rearrange designs across artboards, navigate and animate whiteboards, and work with connected tables and richer documents.

### Added

- Design can select artboards, notes and elements together; move, copy, cut, paste, align, lock and arrange them in one undo step; and copy and paste properties across kinds. Drag notes and frameless pieces into artboards, move elements back onto the canvas or between artboards, and paste layers into a selected artboard. Grouping and ungrouping keep elements in place.
- Design's drawing tools insert text, shapes, lines, arrows, pencil strokes and frames directly into artboards, with snapping and point editing for SVG paths. Picture notes can be cropped, video notes can be added, and note strips offer text, fill, stroke and comment controls. Properties add grid layout, spans, size limits, per-side borders, gradient text and state styles.
- Slides adds element locking and stacking shortcuts, an inline Scale strip with a live preview and grips, links on selected words, and comments anchored to individual list items or table cells. Space, the middle button or a right-button drag pans the stage, and Alt shows distances to nearby elements.
- Docs adds a table of contents block, links to selected words, word and character counts, comment filters, unread marks and thread assignment. Word and PDF exports ask which tabs to include, and the table of contents is kept in print, HTML, Word and Markdown exports.
- Sheets adds named ranges, cell and sheet protection, hidden sheets, default values and limits, more chart types, and named versions with change summaries. Connected tables can ask the owning agent to load or refresh records, with confirmation of a new call, progress and failure reasons; agents gain connected-table edits, reads and the `refresh` command.
- Whiteboard adds links to elements on the same board, a Back button after a jump and a Go to section menu. Flowing dashed arrows show direction, respect reduced motion and can be exported as an animated GIF or a silent MP4.
- Data adds a shared autosaved draft, draft history and restoration, auto-publish controls, and connector sharing, execution identity and shared results. Connectors can read sheets. Sources show counts, failures and retry details; history rows offer Restore, and links show their destination in a card.
- Comments across artifact types support people and agent mentions, editing, a composer in the All comments panel and a pin for an unfinished draft. Empty artifacts offer a What should it be? field that carries the person's brief into the agent handoff.
- A Hermes Agent plugin provides Artifact, ArtifactData and ArtifactComments through the stdio Harness bridge, carries its own runtime in the release bundle and reconnects sessions without losing undelivered messages.

### Changed

- Design exports an entire project in numbered ZIP files when needed, and one-file HTML embeds imported stylesheets and their assets, reporting anything it cannot include. Slides' Best quality web exports keep original pictures until the size limit requires reductions; PDF and web exports warn about slides still being written.
- Selection and formatting bars fold controls that do not fit. Design's toolbar can move between the top and bottom from the artifact menu, with a Comment button at the bottom; Slides fits narrow windows and adds a Comment button and video controls. Motion's floating playback and action bars join at the bottom when space is limited.
- Motion export starts in one click, reports a successful save in a toast and keeps a file available to save again when the host cannot save it.
- The website's home page runs live demos for all nine types, each replaying an agent creating and revising a Juniper Coffee showcase artifact. `npm run desktop` builds and launches Desktop with renderer hot updates and automatic restarts for main-process and runtime changes.

### Fixed

- Slides refuses unsafe SVG markup, resource links and SMIL targets, and Docs normalizes and rejects unsafe link schemes. MCP and ChatGPT cards accept messages only from their parent, including hosts with an opaque sandbox origin.
- Desktop closes views left by a failed open, checks subframe redirects, preserves overlay focus and disabled commands, applies the chosen theme at startup and validates external URLs through one path.
- Design and Slides catch up on files changed during a disconnected event stream while retaining the camera, selection, drafts and unsaved edits. Slide page numbers follow additions, moves, deletions and undo; undo restores deleted slides and elements with their original tags and classes.
- Design prototypes start from their initial state each time they play on the canvas. Zoom keeps live artboards stable and overlays at screen size; grouping, stacking, locks, paste and drag placement preserve the intended layout. Resize handles in Whiteboard and Docs and percentage-positioned elements in Design follow the pointer correctly.
- Input-method Enter and Escape no longer submit fields, close panels or trigger editor shortcuts while confirming a candidate. Number fields validate bounds and ambiguous input, announce adjustments and commit before Save.
- The Ask pane stops showing a request as waiting when its owner receives it, including through assignment, an inbox take or an open wait; another session taking a message does not mark the owner's request delivered. Docs keeps comment send context across offline retries.
- Data recalculates expressions that read `dash.params()` when filters change and keeps sources when applying a page-only shared draft. Connected-table refreshes can be retried after one minute when an agent never answers, and Sheets explains Excel export losses in plain language.

### Integrators

- The shipped `hermes` harness profile supports L3 stdio integration. Hermes and the Python stdio example route only explicitly identified owner messages as user turns; messages they cannot hand on are returned with `inbox.return` or retained for the next tool result. Hermes sends a tool call only once when its bridge fails.
- Shell messages add Whiteboard element navigation and link copying, and an optional unread-comments flag on chrome reports. Hosts can provide `room.participants()` / `GET _api/participants` for mentions. Owner inbox delivery emits `wake/state` with `via: "taken"`; returning undelivered messages uses `via: "inbox"` when messages remain waiting.
- A failed refresh of declared hosts keeps the last successful declaration, and only the latest host hello applies. A host theme without an accent clears the previous host's accent from the Shell and Page runtime. The Harness protocol version remains 1.

## [0.17.0] - 2026-11-26

Edit video footage in Motion, draw with a pen or touch on Whiteboard, and make artifacts from OMP.

### Added

- Motion can add a video from a file picker or a drop, keep the chosen part and convert it to an H.264/AAC MP4 under the 20 MiB upload limit. Trim clips on the timeline, set their start and end, split at the playhead or remove the video from a scene; edits can be undone. Clips can play from an offset at 0.25–4× speed with their own sound and captions; the score ducks beneath speech, and MP4 and HTML exports keep the sound and captions. `kit.count` animates a number to the value in the markup.
- Motion adds Read as text and Describe scenes aloud, Undo and Redo in the touch panel menu, grouped comment marks on the timeline, and explanations when a text's own styling disables a control.
- Whiteboard adds editable SVG layers, pressure-sensitive pen strokes, stylus erasing, lasso selection and touch gestures, with improvements to text overflow, embedded content and keyboard access.
- OMP support: `omp plugin install npm:omp-open-artifact` installs the Artifact, ArtifactData and ArtifactComments tools, the skill and `/open-artifact`. Page requests and comments reach the owning session, including after resume, and the adapter follows new, resumed and forked sessions.
- The official website at [open-artifacts.ai](https://open-artifacts.ai) includes English and Simplified Chinese documentation, raw Markdown and `llms.txt` for agents, and a live browser playground running the real editors with a simulated agent.
- Design System fonts can declare OpenType `features` and a `unicodeRange` in `tokens.json`; valid values become `@font-face` rules, and invalid values produce check errors without removing the font.

### Changed

- Desktop tabs can be reordered, scroll when they overflow and have their own menus. Top-level view connections use WebSockets, with an event-stream fallback, to avoid the browser's connection limit. The desktop and development Dock icons use the coloured brand mark.
- Design System asset previews choose a light or dark backdrop when a mark needs contrast. Read-only token values wrap to show their full contents, and agents follow the questions in a design system's README before building.
- DSH shows the person's own words for a page request and an expandable chip for the selection, while preserving the full request sent to the agent.

### Fixed

- Ask messages are sent in full. The Shell and editors refuse input over 8,000 UTF-8 bytes and keep the draft; Docs' Ask Agent uses the comment limit of 4,096 bytes, including its `@Agent ` prefix. Comments, replies and edits over 4,096 bytes are refused instead of silently shortened. Requests leave room for the selection appended to the person's words, and failed sends preserve drafts.
- Saving with Command/Ctrl-S inside a Design System field commits the draft before saving and keeps focus, including on non-Latin keyboard layouts.
- OMP accepts a wake without waiting for the entire agent turn to finish, preventing duplicate deliveries of long-running requests. Repeated turns replace the existing Open Artifact prompt block, and a source checkout keeps its tracked skill file.
- `publish` refuses mistaken `file_path` or `asset` arguments and points the caller to `upload`; hosted uploads use base64 `files`.

### Integrators

- The optional `wake.request.parts` feature lets `wake.deliver` entries in `source.requests[]` carry `userText` (the person's words with line breaks) and `selectionSnapshot` (a bounded description of the selection at Send). The full agent text is unchanged, so adapters that ignore the fields keep working. Docs comments sent to the agent preserve the same parts through the Shell broker; `CommentsCapability.sendToAgent` and `POST _api/comments/send` accept them too.
- A shipped OMP harness profile (`omp`, L3 over the Harness API) identifies sessions with `OMP_BASH_SESSION`. The Harness protocol version remains 1.

## [0.16.3] - 2026-11-26

Choose where new artifacts go, see each artifact's project, and stop leftover comment monitors.

### Added

- New artifacts go under the Open Artifact folder (`~/OpenArtifact/<project>/<slug>`) or in the workspace (`<workspace>/artifacts/<slug>`), as the `artifactsLocation` setting says. The call's own folder comes first, then the person's entry for the project, the project's `.agents/open-artifact/settings.json` (only `artifactsLocation` and `artifactsDir` are read), the person's setting, the harness profile, and then the Open Artifact folder. In a Git checkout the daemon writes `artifacts/.gitignore` when it makes that folder. A workspace-confined daemon reads none of these.
- `open-artifact config` lists, gets, sets and unsets the plain settings in the person's file, a project's file (`--project`), or the person's entry for a project (`--local`). Only the person changes them.
- `open-artifact doctor` says where a session keeps new artifacts for a folder (`--workspace`, otherwise where it runs) and who chose that, whether the Open Artifact folder can be written, which keys in the project's settings file are not used, and which `projects` entries point at folders that are gone. For Claude Code, Codex, Copilot CLI and Cursor it warns when the app keeps its agent to the working folder and names the setting to add. For Claude Code and Codex it reports ok when the app's own settings already allow the folder.
- The daemon's home page and the library page (Desktop's home tab, the DSH plugin) show the project each artifact was made for, and filter by it: a row above the grid on the home page, a Project submenu and search on the library page. Desktop's sidebar shows the project when you point at a row.

### Changed

- Every shipped harness profile except Pi keeps new artifacts in the workspace, since those apps ask before writing outside the working folder or refuse to. Records keep their project (a linked worktree counts as its repository's project), and listings and reuse group by project.
- The icon is a new line mark of two overlapping rounded squares, in the plugins' SVG and PNG icons, at the top of the ChatGPT, MCP app and MCP pages, and in the sidebars of the DeepSeek Harness, Desktop and the library page. Desktop's app icon is the mark in white on the brand blue.

### Fixed

- The Claude Code plugin's comment monitor (`open-artifact watch`) exits once the Claude Code process or the shell that started it is gone, or once its output can no longer be written. Before, a session that was closed without stopping the monitor (on Windows a child process outlives its parent) or that crashed left a Node.js process behind ([#32](https://github.com/openartifactsai/open-artifacts/issues/32)).

### Integrators

- `HarnessPolicy.artifacts` (`home` or `workspace`) says where a harness's sessions put new artifacts when neither the call nor the settings say; leaving it out means `home`. Every shipped profile except Pi now sets `workspace`.
- `HostLibraryFilter.workspace` also matches artifacts made for a project that the folder is in or holds, and `ArtifactView.project` names that project. The Harness protocol version remains 1.

## [0.16.2] - 2026-11-25

Update signed Open Artifact Desktop releases from GitHub, and keep undelivered messages when agents reconnect.

### Added

- macOS Apple Silicon desktop releases check stable desktop versions on GitHub after launch and every six hours. A button beside Settings in the sidebar appears only when an update is available; clicking it opens the update window and starts a download with actual byte progress, cancellation and retry. Automatic downloads are optional and separate from runtime update policy.
- Desktop downloads verify ZIP size and SHA-256, then pass the verified archive to the native macOS updater for code-signature verification and installation. Restart and Update waits for pending saves and asks about unsaved work; a staged update also installs on normal quit.
- Desktop releases include a static update feed generated from the final signed and notarized ZIP. Publication validates its version, download URL, byte count and digest, preserves immutable assets and verifies public downloads.

### Fixed

- Comments, requests and notes that an agent could not take after reconnecting, a daemon restart, or the first DSH/Pi attach wait in its inbox again, so a later tool call, wait or attach can receive them instead of losing them with the host process.

### Integrators

- The optional `inbox.return` feature and method put undelivered messages back in the adapter's own session inbox, ahead of newer messages; an open wait receives them immediately. Each call accepts up to 500 messages, each up to 256 KB. The kit returns declined messages after automatic re-attachment; with an older daemon it adds retained messages to the next `call()` or wait. DSH and Pi also return messages their first attach could not hand on. The Harness protocol version remains 1.

## [0.16.1] - 2026-11-25

Keep an agent that runs in a sandbox to its session's workspace, even though the daemon runs with your full rights.

The first signed macOS desktop release uses the separate `desktop-v0.16.1` tag.

### Added

- A daemon started with `OPEN_ARTIFACT_WORKSPACE_FOLDERS_ONLY=1` works only inside the calling session's workspace: making, reading and listing artifacts, ArtifactData's `file_path` and `out_file`, file paths in type actions (an upload's `file`, docs import and export), and artifact pages and archives. Anything outside answers `not_granted`. A symbolic link out of the workspace, or a workspace folder replaced by another, is refused too. Without the variable nothing changes.
- A write refused because `if_match` no longer matches says `executionStatus: "not_executed"`, so an agent knows nothing was written.
- macOS Apple Silicon desktop releases ship as Developer ID signed, hardened, Apple notarized and stapled ZIP and DMG downloads, with SHA-256 checksums. GitHub Actions validates signing credentials, tests the signed app and publishes immutable assets from `desktop-v<version>` tags. Local ad hoc packaging remains available.

### Fixed

- On macOS, a workspace under `/var` or `/tmp` is recognised when its path is spelled through the system's link to `/private`.

### Integrators

- `startDaemon({ workspaceFoldersOnly: true })` turns on the same confinement as the environment variable, for apps that run their agents in a sandbox. Each call is checked against the workspace the session gave (`caller.workspace`); a session without one cannot make or open artifacts there. A listing shows only artifacts inside that workspace, `scope: "all"` included. See "A sandboxed agent: workspace folders only" in the integrator guide's security page. Nothing in the Harness API messages, `harness-kit` or the Shell changed.

## [0.16.0] - 2026-11-25

Make artifacts from Pi, and install an artifact as an app of its own from Open Artifact Desktop.

### Added

- Pi support: `pi install npm:pi-open-artifact` gives Pi the Artifact, ArtifactData and ArtifactComments tools, the `open-artifact` skill and `/open-artifact <type> <what to make>`. Comments and requests from a page reach the Pi session that made the artifact: your own words as a message from you, a collaborator's comment or a background task's result as a separate note the model reads. Pages show whether Pi is working, and follow the files Pi's own write and edit tools change.
- Open Artifact Desktop can install an artifact as an app of its own, from a card, a sidebar row, a tab's menu or the File menu. The app opens that one artifact in its own window and hands everything else to the desktop app. Installed apps can be uninstalled, repaired, and are refreshed when the desktop app changes.

### Fixed

- Desktop restarts a daemon running from an installed app before that app is moved or removed, and at start restarts only a daemon whose installed app is gone.

### Integrators

- A shipped harness profile for Pi (`pi`, L3 over the Harness API, session variable `PI_SESSION_ID`, markers `PI_CODING_AGENT` and `PI_SESSION_ID`). `plugins/pi` is a second full adapter on `@open-artifact/harness-kit`, alongside DeepSeek Harness, and reports its profile in `hello` so a daemon without the shipped file knows it too. Nothing in the Harness API, the kit or the Shell changed.

## [0.15.0] - 2026-11-25

Create free HTML pages and custom artifact types, publish them on sites, and work with artifacts in the new Open Artifact Desktop app.

### Added

- Page is a built-in artifact type for HTML experiences, with declared capabilities for data, files, comments, users, rooms and network access. Pages can update themselves and capture snapshots.
- Create, check, package, install and update custom artifact types. Publish types to Node and Cloudflare sites, discover them on site type pages and install them with consent. Project and installed types run with restrictions appropriate to their trust.
- Open Artifact Desktop provides a local library, artifact tabs, search, settings, downloads and service controls. Connect sites, open published artifacts, and choose to open agents' artifacts in the app.
- Start built-in artifacts blank without an agent, add existing folders to the library and relocate moved artifacts. Messages for unowned artifacts wait for the session that takes ownership.

### Changed

- Data exports PDF directly with selectable text and links; Print remains available separately. Dashboards written with claude.ai's design tokens retain their appearance.
- Copying a share link uses the same shareable address across the title menu, export panel and slide or sheet links, enabling network sharing when needed.

### Fixed

- Docs preserves edits made in a second tab and recovers pending edits from a closed page. Wide tables can scroll into the space beside the text.
- Page views receive the current connection and peer state immediately, and pages that publish their own HTML can continue publishing without stale versions or duplicate runtime scripts.
- Browser discovery finds Windows Chrome and Edge installations in configured system and per-user locations.

### Integrators

- Harness adapters can open a view without an agent session using `view.open`; Shell reports save state and can hide its artifact switcher for hosts with their own library. The harness kit adds view, daemon restart and stop controls, and embed save-state callbacks.
- Wake messages for unowned artifacts are retained until ownership is assigned and delivered in order with their send times. Shell messages to a host also preserve their order.
- Hosts can serve Page artifacts and published custom types; see the hosting and integration guides for capabilities, site configuration and trust restrictions.

## [0.14.7] - 2026-11-25

Data prints the dashboard again: Export → PDF and the browser's Print showed a blank sheet.

### Fixed

- In Data, Export → PDF and the browser's Print showed a blank page with only the data note under it (#24). The print rules that hide the editor around the dashboard also hid the dashboard's own content. The dashboard now prints at its full length, with the data note under it and nothing of the editor around it.

### Integrators

- The Harness API, Shell and wake messages, harness kit, stdio bridge and shipped profiles are unchanged.

## [0.14.6] - 2026-11-23

Design lists the errors of its artboards where you can see them and asks the agent to fix them, and the MCP App card says when the app keeps the artifact's page out of the conversation, as Codex does, and always leaves a way to open the page.

### Added

- Design shows "N errors" at the top right when artboards on the page have errors. It opens a list with each artboard's messages and "Ask agent to fix" for all of them, and closes itself once no artboard has errors.
- Each artboard with errors has a notice underneath with the count, "Ask agent to fix" and ×. Closing it leaves a warning mark in the artboard's name strip that brings it back, and a closed notice comes back by itself when the artboard's errors change. The request names the files under `project/` and lists each message (deduplicated, at most 10 per artboard); when the agent can't be reached, it waits in the list with "Copy the request".

### Fixed

- In Codex, the `ShowArtifact` card showed only the browser's "This content is blocked" page, and Open in browser seemed to do nothing (#19). Codex shows only https pages inside MCP App cards, so it refuses the page the daemon serves on this computer. The card now says so at once, hides the browser's error page, and offers Open in browser and the page's address to copy.
- When the page does not show for another reason (the app may first ask the person to allow it), the card says so after a few seconds, with Retry, Open in browser and the address.
- When the app does not open the link (it answers with an error, offers no link opening, or does not answer within 3 seconds), the card points to the address to copy.

### Changed

- The card's view declares the network permission its frame needs in `_meta["openai/ui"].permissions` (`loopbackNetwork` for a daemon on this computer, `localNetwork` for one on the local network), which apps that keep MCP Apps on a public origin need before Chromium lets the frame through.

### Integrators

- The Harness API, Shell and wake messages, harness kit, stdio bridge and shipped profiles are unchanged. For MCP Apps hosts, [docs/integrating/tools.md](docs/integrating/tools.md) describes what the `ShowArtifact` view needs: its frame origin in `frame-src`, and the network permission it declares.

## [0.14.5] - 2026-11-23

Slides preserves polygon clips on panels and photos in the editor and exports, including editable PowerPoint shapes and picture crops.

### Added

- Slides accepts `clip-path: polygon(...)` in inline styles and shared `deck.css`, with px, percentage and mixed `calc()` coordinates. Shared stylesheet tokens can set fixed corner cuts that stay the same size as a frame is resized.
- Plain clipped panels export to PowerPoint as editable custom shapes, and clipped photos as pictures with editable crops and polygon outlines. HTML, PDF and PNG retain the CSS clip; clipped containers with children, crossing outlines, or clips combined with borders, shadows, filters or rounded corners become pictures in PowerPoint and are listed in the export notes. Thanks to @rodriguezst for PR #18.

### Fixed

- Unsupported clip paths now explain what to use instead: `border-radius` for rounded or round frames, `polygon(...)` or an SVG for other outlines, and the border box as the polygon reference.

### Integrators

- The Harness API, Shell and wake messages, harness kit, stdio bridge and shipped profiles are unchanged.

## [0.14.4] - 2026-11-23

Artifacts load inside Electron apps whose windows use `file://`, agents can write long formulas to Sheets, and Motion films can play captioned cuts of a video's own sound.

### Added

- A Motion narration line can name a video asset and a `from` time to play a cut of the clip's own sound with captions. Cuts use the same loudness target, ducking, live player and export mix as recorded narration; the clip is decoded once for all its cuts. Video playback adjusts its speed slightly to keep the picture with its sound.
- A Japanese README links from the English and Simplified Chinese READMEs.

### Changed

- Every MCP tool argument has a description, including its enum values where applicable, for apps that show agents descriptions without the schema's enum list.

### Fixed

- A ticketed Shell view works inside an app's iframe, including a window loaded from `file://`: it sends commands and events through the daemon without greeting or listening to its parent frame. Local built-in type pages no longer send a `frame-ancestors` directive that refuses a `file://` or custom-scheme ancestor.
- Original types served by frame-host also load under a `file://` app. They check incoming frame requests instead of sending a `frame-ancestors` list that cannot name the app, and the daemon lists each local type server's per-artifact frame origins.
- An agent's Sheets `writeCells` accepts formulas containing long Chinese or English text, including batches of more than 50 different long texts, without asking the agent to show them to the person first. The editor's own paste checks are unchanged. Fixes #17.
- Quickstart with the intent `other` recommends no type and lists all types, instead of accidentally recommending Design System from words in its description.

### Integrators

- For a window loaded from `file://`, use `mode: 'view'`, load the ticketed `embedUrl` in your iframe, and give `embedArtifact` a transport rather than the iframe. The Shell uses the daemon channel even when framed; the host protocol remains 1.
- `embed.origins` now includes a `kind: 'frame'` pattern (`http://*.frame.localhost:<port>`) for each local type server, with its `type`. Allow these patterns when enforcing the daemon's origin list so original types can load.
- Tool argument descriptions now state their accepted enum values. The Harness API methods, harness kit, wake messages, stdio bridge and shipped profiles are unchanged.

## [0.14.3] - 2026-11-23

A whiteboard fits and zooms out fully in a narrow pane, live boards, dashboards and films stay in step when answers and changes cross or a connection drops, the daemon says when it stops, and an Electron app is shown how to stop its daemon on quit.

### Changed

- A whiteboard zooms from 5% to 800% in a view of any width. Views up to 900 px wide, and touch devices, had a minimum of 60%: there "Fit the board" stopped at 60% with part of the board out of view, "Zoom out" was disabled, and ctrl/⌘ + wheel did not zoom out.
- `daemon.log` gets `daemon <version> stopped (<why>)` when the daemon stops by itself: `SIGTERM` (`open-artifact daemon stop`), `SIGINT`, `SIGHUP`, `idle` (in place of `idle: exiting`), or `leaving for runtime <version>`. A log without it ends with a daemon that was killed.
- `@open-artifact/motion-export/build` exports `RASTER_FRAME_ENTRY` and `STANDALONE_AUDIO_ENTRY` without a file extension (`./raster/frame-entry`, `./standalone/audio-entry`); the helper adds its own (`.js` from npm, `.ts` in the repository). The declarations used to name `.ts` files the npm package does not ship. The builds themselves already worked from the installed package and are unchanged.

### Fixed

- A `SIGTERM`, `SIGINT` or `SIGHUP` that reaches `open-artifact daemon run` while it starts no longer ends the process with `daemon.json` and `daemon.lock` left behind. The handlers are in place before the daemon takes its lock, and a signal that comes early is acted on once the daemon has started.
- Whiteboards, Data dashboards and Motion films no longer lose or undo changes when the answer to a page's save and someone else's change arrive out of order. A deleted element could come back, an older change could replace a newer one, and an agent's edit to a file merged into a page's save showed only after the next change. The type server now numbers its changes (`epoch` and `seq` on each `db` event, write answer and listing), and a page keeps, per document, only what is newer than what it has. (Replaces the approach of PR #15, which kept a deletion history per document; thanks to dunature for finding the races.)
- A page whose event stream dropped (sleep, a network change, a restarted type server) shows what changed while it was away, without a reload. Every stream starts with a `db` event saying where the store stands; a page that heard less reads the documents again in the background, and editing stays open.
- A whiteboard ink added on a computer whose clock is behind lands after the inks already saved, instead of sorting before them and being the first to go when the palette is full.
- The end-to-end harness no longer stops Chrome's renderer on a page that starts a module worker. It asked its questions in workers too, and Chrome 157 fails a check of its own when `location` is read in a module worker whose script has not all arrived; that was the intermittent `renderer crashed: iframe …/whiteboard/…` of the Cloudflare suites (`cloudflare-link` on a first run). Workers are now watched for errors and never asked.

### Integrators

- An Electron app that forks the daemon in a utility process should ask it to stop before it quits: `child.kill()` (`SIGTERM` on macOS and Linux), then a bounded wait for `exit` (the daemon waits up to 6 s for its type servers; the example waits 8 s). Electron otherwise ends the process without a signal, and `daemon.json` and `daemon.lock` stay behind with the type servers cut off. `docs/integrating/runtime.md` says how, and `examples/harness-electron` does it (`stopDaemonUtilityProcess` in `src/daemon-spawn.mjs`, called from `before-quit`).
- `@open-artifact/runtime`'s `db` capability gains an optional `listing(collection)` (`{documents, epoch?, seq?}`), and `write` may resolve with a receipt (`{epoch, seq, documents}`). `DbChangeEvent` gains optional `epoch`, `seq` and `resync`; an event stream now opens with `{changes: {}, resync: true, epoch, seq}`. A host or test double that sends none of these still works: pages fall back to the previous behavior. A `listing` refused as `invalid` or `not_granted` (a Shell from 0.14.2 left open while the daemon was upgraded brokers no `listing`) is asked again as `list`, and the page keeps to `list`.
- The Harness API, the Shell and wake messages, `@open-artifact/harness-kit`, the stdio bridge and the shipped profiles are unchanged.

## [0.14.2] - 2026-11-23

Whiteboards restore their view before appearing, keep it across hosted-page reloads, and show pending saves without false failure warnings.

### Changed

- The Shell keeps its loading cover over a whiteboard while it restores its camera, loads fonts and pictures, and paints drawings. History and Comments keep their toolbar slots during reloads, and a brief save no longer flashes “Saving…”.
- Editors report edits waiting for a debounced write as `saving`; `unsaved` is reserved for a failed save.

### Fixed

- A whiteboard on a cloud host keeps its camera across reloads even though its page token changes. Camera, recovery copies and remembered agent status use a stable artifact identity; recovery copies are also scoped to the viewer and role, and obsolete token-based copies are removed.
- Refreshing while the old page finishes a save no longer uncovers the new page before it is ready. A page that stops reporting readiness cannot keep the Shell covered for more than ten seconds, and static-page links appear promptly again.
- Whiteboards save their camera when leaving the page, keep drawings painted while they remain in view, and preserve the view's centre when restoring a zoom outside the compact range.
- A whiteboard that fails to load without pending edits no longer reports unsaved work. A failure while starting its services reveals the page and stops the services already started.

### Integrators

- Chrome protocol 1 adds optional `ChromeReport.ready`: send `false` before the frame loads to keep the loading cover up, then `true` when the initial view is restored. Once shown, the document ignores later `false` reports; the cover is capped by `CHROME_READY_TIMEOUT_MS` (10 seconds). Pages that omit it keep the existing behaviour.
- `@open-artifact/runtime` exports `shellArtifactId()` and exposes the same stable id as `ShellConnection.artifactId`, for page state that must survive cloud-host token changes. They return `null` outside the Shell or when no id was supplied.
- `ChromeSaved` keeps the same values: report `saving` for pending writes, including the write debounce, and `unsaved` only for a save failure. The Shell waits 500 ms before showing “Saving…”. The Harness API, host messages, harness kit, stdio bridge and shipped profiles are unchanged.

## [0.14.1] - 2026-11-22

Open Artifact runs inside an Electron app whose `RunAsNode` fuse is off: the app starts the daemon itself, and type servers run in worker threads.

### Added

- An agent app can start the daemon process itself: `createHarness({ daemon: { spawn } })` (and `ensureDaemon({ spawn })`) hands it the runtime's entry, the arguments, the environment and the log file. The kit still chooses the runtime, waits for the daemon, checks its version and tries the next runtime, and its `daemon_failed` error says what the app's start threw. An Electron app with its `RunAsNode` fuse off forks the daemon with `utilityProcess.fork`.
- When the daemon runs inside an Electron process (`process.type` is set, as in a utility process), it runs the type servers whose command is `node` in worker threads of its own process instead of child processes, since its executable must not be started as Node. Under plain Node, or Electron running as Node, it keeps child processes; it starts nothing to decide. `OPEN_ARTIFACT_NODE_CHILDREN=process|threads` decides instead. Starting, restarting on a type change, stopping when idle, crashes and logs behave as with processes.
- `open-artifact doctor` says how type servers run ("Type server processes"), the daemon's `/__open-artifact/health` answers it as `nodeChildren`, and the daemon log says it once.
- `examples/harness-electron` shows the utility-process start beside the default one (`OA_EXAMPLE_DAEMON=utility`).

### Changed

- `harness.installSkill` passes `opens: 'host'` when the app gave `createHarness` an `open` callback and did not pass `opens`, so the skill the kit renders itself (no daemon, or one without `skill.get`) says the app shows pages, as the daemon's rendering does.
- When the daemon stops, it waits for type servers running in threads to end before it exits.
- A type server's state file (`.artifact-server.json`) also records its thread when it runs in one, and is removed only by the server that wrote it.

### Fixed

- A daemon started by an Electron app with its `RunAsNode` fuse off no longer starts a copy of the app when it leaves for a newer runtime; it stops and the app's kit starts the newer one on its next connection.
- `examples/harness-electron` no longer hangs at start: it awaited `app.whenReady()` at the top level of its main module, which Electron resolves only after that module has finished.
- The type declarations in the published libraries (`@open-artifact/harness-kit`, `@open-artifact/protocol` and the rest) import `./x.js` instead of `./x.ts`, a file the package does not have. `scripts/build-npm.mjs` rewrites them and fails when one is left.
- The Shell names the harness that owns an artifact by its profile `title` instead of its id: the Ask pane ("Messages go to the Cindy session…" rather than "the cindy session"), its offline note, the open-session button and menu item, and the owner badge on the home page. A harness whose profile has no title still shows its id as it is.
- The integrator guide and the Harness API reference document the skill helpers' `opens` option (its values and its default) and what `caps.library` does: it is only recorded and shown, and can be left out by an app with no list of artifacts.

### Integrators

- New kit option `daemon.spawn` (types `DaemonSpawn`, `DaemonStart`, `DaemonExitSource`). Without it nothing changes. The Harness API, the protocol (still 1), the Shell messages, the stdio bridge and the shipped profiles did not change, so there is no new `hello` feature.
- `env` given to `spawn` has no `ELECTRON_RUN_AS_NODE`; in a utility process `process.argv` already has the shape the daemon reads, so fork the entry as it is. Pass `OPEN_ARTIFACT_NODE_CHILDREN=threads` in that `env` to say so explicitly; an app with the fuse on that forks the daemon in a utility process and wants child processes passes `process`. A daemon in a utility process ends with the app. Details and limits in `docs/integrating/runtime.md`.
- The `.d.ts` files of the npm packages now name `.js` files in their relative imports, so a project on `moduleResolution: node16`/`nodenext`, or a tool that reads the specifiers as written, finds them. Nothing else in the declarations changed.
- An artifact's `owner` (in `GET /api/open-artifact.artifact` and the library list) has a new optional `harnessTitle`: the profile's `title`, left out when the profile has none. To have the Shell show your app's name, report it as the profile title: `createHarness({ profile: { title: 'My App' } })` (an existing option; no new `hello` feature).
- Pass `opens` to `installSkill` (and `renderSkill`, `localSkill`, `keepSkillInstalled`) so the skill tells your agent how pages open in your app: `host`, `agent-browser`, `system` or `link`. Left out, `harness.installSkill` and the daemon pick `host` when you pass `open` (an `opens` you pass wins); the standalone `installSkill(client, …)`, `renderSkill` and `localSkill` use only what you pass.

## [0.14.0] - 2026-11-22

Build Open Artifact into your own agent product: an SDK for agent apps, pages shown inside the app, comments delivered to the right session, and a runtime that keeps itself current.

### Added

- `@open-artifact/harness-kit`, an SDK for agent apps. It finds or starts the daemon, reconnects, hands the app's agent the three tools, routes comments and requests sent from a page to the session that owns the artifact, and installs the skill under the app's own command name. It comes with a stand-in daemon for an app's own tests.
- Artifact pages inside an agent app, in a frame or as a top-level view: the app gets the list of origins to allow, a handshake with the page's toolbar, the app's colour scheme, export destinations, thumbnails, and what the person is looking at as context for the next message.
- An agent app can describe itself in a profile file (`open-artifact harness add | list | remove`) instead of needing code in the daemon: its agent's name, how its hooks answer, how an idle session is woken, and rules for what its agent may make.
- Types served from another computer are marked wherever a type is described, with the domain their page and content are on. An app chooses whether to show such pages (`allow`, `ask`, `deny`), and creating an artifact of a type that cannot be reached says which address failed and why.
- `open-artifact runtime status | update | pin | policy`. The runtime on a computer is the newest compatible one any app brought or the person installed; a check for a newer one runs at most once a day and downloads nothing until asked, unless the policy is `auto`. A download is checked against the registry's sha512 integrity; provenance attestations are recorded but not verified.
- `open-artifact doctor` checks a computer's setup; with `--harness <name> --session <id>` it runs a conformance script against a running agent app, and it checks that types on other computers answer.
- `open-artifact harness --stdio`, the same API over a process's stdin and stdout, for apps not written in JavaScript, with a Python example.
- A single-file executable of the runtime can be built from source (`npm run build -- --only sea`) for computers without Node.js. It was built and tested on macOS arm64 only and is not attached to releases yet.
- `open-artifact skill render | install` and `open-artifact --version`.
- A guide to integrating an agent product, topic pages and reference specifications under `docs/integrating` and `docs/spec`, in English and Chinese, with runnable examples in `examples/harness-node`, `examples/harness-electron` and `examples/harness-stdio`.
- User and agent guides and a guide for each artifact type, in English and Chinese, under `docs/`.

### Changed

- An artifact last written by a newer release of its type than the one installed opens read-only, with a line saying how to update; agents' writes to it are refused rather than risk dropping what the newer release stored.
- When a session other than the one that made an artifact changes it, the artifact's comments go to that session from then on, and the earlier session is told.
- A message sent from a page says when the app put it in the conversation for the person to send, instead of saying it was sent to the agent.
- Agents include the artifact's link in their reply whether or not the page opened by itself.
- The DeepSeek Harness and ZCode plugins run on the SDK. The DeepSeek Harness plugin starts the newest compatible runtime on the computer rather than always its own copy, shows who sent a comment, and delivers a collaborator's comment or a finished task as a notice rather than as the person's own message.
- Deleting a document with `ArtifactData` counts as an edit of the artifact, not as removing it.

### Fixed

- A type served from another computer is no longer sent the artifact's folder path on this computer, and the daemon no longer follows that server's redirects or reads answers of unbounded size from it.
- On Windows, waking an idle session no longer tries to run a `.cmd` file, which Node.js refuses; an `.exe` is looked for first.

### Integrators

- The Harness API is still protocol 1 and every change is an addition. `hello` answers a list of feature names; test for a feature before calling a method added in this release (`skill.get`, `commands.list`, `embed.origins`, `shell.command`, `view.context`, `runtime.status`, `runtime.update`).
- A wake's `source` always carries `reason` and `from`. Treat only the owner's words as the person's message; `@open-artifact/protocol` types them as required, and `wakeSourceOf` fills them in for a wake from an older daemon.
- JSON-RPC error numbers are the same on the WebSocket and the stdio bridge: `invalid_argument` is now -32602 on the WebSocket (it was -32000). Switch on `error.data.code`, which did not change.
- The Shell takes `host_hello` only from an origin a connected adapter declared in `caps.open.origins`. While no adapter declares any, a page that frames the Shell is still taken as its host but gets no prompt or comment text, links or saved files. A page loaded from `file://` has no origin to declare: use a custom scheme or the top-level view.
- What an adapter reports about its harness is data: `nudge`, `mcp`, `skillsDir` and `sessionWorkspace` are read only from a profile file on disk. Profiles now name their hook format (`hookDialect`) and wake command (`nudge`, a program and arguments run without a shell).
- Tool definitions list each action's kind (`read`, `write`, `ui`, `remove`, `person`) and the actions that reach another computer for a remote type; over MCP both are under `_meta`, and `openWorldHint` is true once a remote type is installed.
- `dsh-open-artifact` is built on `@open-artifact/harness-kit` and no longer ships `skills/open-artifact/SKILL.md` in the repository; the file is written at build time.
- `dsh-open-artifact` ships `scripts/open-artifact.mjs` and `vendor/runtime.json`, so its folder is a runtime folder: the daemon records the runtime the plugin carries, and other apps on the computer can start it.
- From this release on, `node scripts/changelog.mjs --check` requires this section whenever the protocol, the SDK, the shipped profiles or the stdio bridge changed.

## [0.13.0] - 2026-11-22

Publish artifacts to a site of your own: a cloud host for a server, a LAN machine or Cloudflare, with sign-in, sharing, plugins and a remote MCP endpoint.

### Added

- A cloud host serves artifacts on the web with sign-in (an owner key, OIDC, GitHub or Cloudflare Access), sharing with people or by link, and the owner, editor, commenter and viewer roles. Its home page lists your artifacts and those shared with you, with upload and a trash.
- The host runs as one Node process on a server or a LAN machine (plain http is allowed on a LAN), with a Dockerfile and deployment files for Docker and AWS, or on Cloudflare as a Worker with Durable Objects and D1. A same-site mode serves artifact pages under the host's own domain when you have only one.
- `open-artifact remote` connects a computer to a host: sign in with a device code, publish an artifact or a folder, and keep the local files and the published copy in sync both ways. A default site, automatic publishing and install-time presets from environment variables (`OPEN_ARTIFACT_REMOTE`, `OPEN_ARTIFACT_PUBLISH`) are supported.
- Published Data dashboards show a snapshot of their live data, refreshed from the owner's computer (every six hours unless set otherwise).
- Agents reach a host over a remote MCP endpoint (`/mcp`) with OAuth sign-in.
- Host plugins (`@open-artifact/host-plugin`) add sign-in methods, role rules, guards, event handlers, routes and UI to a host from a plain module with typed configuration. Six examples are in `examples/host-plugins`.
- Guides for hosting on a LAN, on a server and on Cloudflare, for connecting agents and for writing plugins, in English and Chinese, under `docs/`.
- A ZCode plugin.

### Changed

- On a host, exports are made in the browser, and Docs exports PDF through the browser's print dialog.

### Fixed

- The Design System editor no longer loses an undo or redo made while a save is on its way.
- Changes written to an artifact's folder in the first moments after it opens are no longer missed on macOS.

## [0.12.5] - 2026-11-22

Design snapshots and exports preserve artboard web fonts, and zooming keeps artboards ready to use.

### Added

- Design embeds the artboard's loaded web fonts in snapshots, image and PDF exports, and Copy as PNG.

### Changed

- Large CJK TrueType fonts are embedded as smaller subsets to speed up snapshots.
- Design retains recently viewed artboard frames across zoom changes, avoiding reloads when zooming back in.

### Fixed

- Design snapshots and exports use the correct web fonts instead of fallback fonts, preventing shifted or clipped text.
- Zoomed-out artboard snapshots stay sharp and wait for fonts before capture. A snapshot missing a font no longer replaces its live frame.

## [0.12.4] - 2026-11-22

Artifacts open faster, with more responsive comments and clearer controls in high-contrast mode.

### Added

- Artifact pages show a loading skeleton while their editor starts.

### Changed

- The Shell opens immediately while the artifact loads, and browsers cache editor assets across artifact visits.
- Opening an editor's framed-page address directly returns you to its Shell, including when the editor needs to reopen.

### Fixed

- Resolving or reopening a comment updates it immediately and allows one status change at a time.
- Long comments and drafts scroll inside their boxes so their controls stay within reach.
- Comment fields and solid buttons remain clearly visible in high-contrast mode, with button fills covering their full area.

## [0.12.3] - 2026-11-21

Motion supports films up to 10 hours and shows rough cuts earlier.

### Added

- The Motion voiceover guide explains how to specify and check the pronunciation of ambiguous Chinese characters
  while keeping captions unchanged.

### Changed

- Motion supports films up to 10 hours across editing, playback and audio.

### Fixed

- Motion shows the rough cut as soon as the first playable batch is ready, including while longer voiceovers
  are still being recorded or uploaded.

## [0.12.2] - 2026-11-21

New artifacts open after the first write, with fixes for Antigravity sessions, whiteboard undo and editor controls.

### Added

- After printing a dashboard that has no print layout, you can ask the agent to add one from the print reminder.

### Changed

- A newly published artifact opens in the agent app as soon as its content is first written. Set
  `open: "never"` to keep it closed.
- Slides supports arrow-key navigation in the bottom toolbar and prevents accidental file drops from leaving the editor.

### Fixed

- Antigravity binds artifacts to the right conversation more reliably. The MCP bridge refreshes its token after a
  daemon restart.
- One Undo reverses an entire whiteboard drag, including pauses, and preserves remote edits made during the drag.
- Docs hides the floating table scrollbar in print, uses the text direction of pending agent placeholders, and
  enforces the link length limit after URL encoding.
- Dashboard calculations reflect the oldest relevant input when showing when their data was updated.
- On macOS, Control–Option–Command–L no longer triggers Copy link to slide.

### Removed

- Whiteboard elements created by the agent no longer show an “Agent” badge on hover or selection.

## [0.12.1] - 2026-11-21

Record narrated Motion films, review scenes as they arrive, and hear the film from the first play.

### Added

- Motion includes a text-to-speech tool that records individual or batch voiceover clips across providers and
  reports clip durations and, on supported models, word timing for captions.
- New Motion guides cover visual explainers, historical films, and animated overlays for existing footage.

### Changed

- The Motion workflow opens the film as soon as the first scenes are available and checks stills scene by scene
  as the film takes shape.

### Fixed

- The Motion player now starts with sound when you first press Play.

## [0.12.0] - 2026-11-20

Create and export animated films with Motion, build interactive sheets, and share read-only slides and dashboards.

### Added

- **Motion** is a built-in artifact type in the CLI and agent plugins. Make animated films in HTML, CSS and
  JavaScript, synthesize a score, add captioned narration, and refine a rough cut in the timeline. Leave comments
  at a moment or on a spot in the frame.
- Motion exports MP4, GIF, MOV with alpha, standalone HTML and source ZIP. The CLI's `stills` command captures
  frames for review. The Motion libraries are available on npm as `motion-core`, `motion-stage`, `motion-audio`,
  `motion-export` and `wasm-motion` under `@open-artifact`.
- Sheets adds interactive tabs with controls linked to cells, pivot tables, saved filter and sort views, and
  links and agent walkthroughs that highlight cell ranges. Tables support column moves, and the format menu
  adds plain text, more currencies, fractions and clipped text.
- Slides and Data support read-only embeds at `#view-inline`. Embedded decks have a slide pager, and a
  `.only` link opens directly to one slide with its builds shown. Framing pages can receive the current
  location and navigate to a slide, document section or sheet through the Shell.
- Dashboards can save rows in artifact storage, including per-reader records. Forms can submit in place,
  and the source list can retry failed loads and flag stale data.
- From an empty Data artifact, choose a dashboard, visual analysis, scrollyteller or visual short, then import
  CSV, TSV, JSON or Excel files for the agent to build from.

### Changed

- Docs starts agent requests from the @ menu or an empty document. The request appears in the text as a
  chip with an agent comment, and the agent's answer replaces it. Find also matches the displayed text of
  dates, dropdowns, people and tab links.
- Slides supports flow margins, custom list markers and numbering, regular-weight phrases inside bold text,
  and link cards. PowerPoint exports carry list markers and numbering, with closer spacing and picture framing.

### Fixed

- Motion's standalone HTML and source ZIP still export from an open tab after an editor rebuild. If GIF,
  MOV or MP4 export needs a component that is no longer available, the editor offers to reload.
- Docs preserves concurrent edits when editing links, keeps rejected comment drafts available to copy or retry,
  docks a wide table's scrollbar, and wraps long identifiers in table exports.
- Slides keeps focus and Undo working after number-field drags, ignores table commands on content that changed
  while the menu was open, and offers a reload after a render error.
- Sheets restores the preceding personal sort on Undo. Dashboards report missing data at the end of print and
  PDF exports and protect uploaded images that a page still uses.

## [0.11.0] - 2026-11-20

Open live artifacts inside MCP conversations, with steadier whiteboards and more ways to style their content.

### Added

- In clients that support MCP Apps, `ShowArtifact` opens an interactive artifact in the conversation. The view can
  go full screen, open in a browser, or send comments back to the agent.
- Whiteboard drawings have seven styles in light and dark. Table cells support fills and heat maps by row or column.
  The drawing styles, fills and heat maps carry through to PNG exports.
- Whiteboard text can show a placeholder and starts editing with a click or tap. Link cards let you open, copy or
  edit a link, and F6 moves focus between the toolbars, board and panels.
- `npm run test-artifacts` opens a browser gallery of editable test artifacts, starting with a whiteboard that
  demonstrates all element types, styles and options.

### Changed

- The whiteboard skill documents drawing styles, text placeholders, table formatting and how agents coordinate
  edits on a shared board. Validation reports unknown drawing styles, how much to trim from oversized drawings,
  and claims that still mark an area as being worked on.
- Clicking a side dot on a whiteboard note or shape adds an adjacent item in available space. Read-only boards show
  a badge, and exported PNGs use the board title as the filename.
- Number fields snap to their step when dragged unless Alt is held. Color fields explain rejected values and
  announce hue and opacity values for screen readers.

### Fixed

- Whiteboard text stays visible and steady during pans and resizes. Panning survives a dropped pointer capture,
  and the board keeps fitting as its view changes size until you interact with it.
- Growing whiteboard text makes room below it. Resizing rotated notes or text keeps the anchored corner in place,
  and pasted text preserves bold, italics and links.
- Concurrent moves and resizes of a whiteboard group merge field by field. Merged table cells preserve their
  formatting, and drawings can include dashed arcs.
- Extra clicks on menus or dismissing a popover no longer activate controls underneath. Popovers configured to
  keep typed input stay open until dismissed, and stepping an empty number field starts from a valid value.
- Whiteboard crop mode can be canceled with Undo, and embedded pages receive keystrokes once you enter them.
- Type servers start without flashing a console window on Windows.

### Removed

- Whiteboards now use DOM rendering exclusively. The Whiteboard WebGL renderer and its
  `open_artifact_engine=off` URL switch are gone.

## [0.10.0] - 2026-11-20

Follow other viewers from the Shell, link-aware Design and Design System editing, and copying that works in the
Claude app's built-in browser.

### Added

- In Sheets, the Shell shows who else is viewing beside History; choose Follow to see what they see, and Stop to go
  back.
- Readable links to a place in a design: `#page-<id>`, `#artboard-<name>` (selects the artboard and brings it into
  view) and `#play-<name>` (runs it on the canvas). Agents give these links when a reply mentions an artboard or page.
- Hovering an element that sits in a link shows its address in Design, with Open for web and mail links; a selected
  element's link shows on the selection bar.
- In the Design System README, a link opens a card to open, copy, edit or remove it. ⌘Z (Ctrl+Z) undoes a change made
  in the card and ⇧⌘Z (Ctrl+Shift+Z, Ctrl+Y) makes it again; a modifier click opens a link while editing.
- A color typed into the Design System picker previews as you type; Escape puts the old color back.
- Without the Shell, the focused artboard view has its Export menu again, with the same formats as Share → Export.

### Changed

- "Send all to agent" sends every open comment at once, so the agent gets them as one message instead of one turn
  per comment.
- Design canvases no longer limit the number of notes; `canvas.json` just has to stay under 1 MiB.
- The Design skill places new, moved and resized artboards in clear space, moves neighbours out of the way when a
  frame grows, and starts from a design system's README.
- Design exports say why an upload could not be included and stop waiting sooner on font hosts that do not answer.
- Long menus fit in a short window and scroll.

### Fixed

- Copy as PNG, SVG or HTML, copying layers, and Design System copy buttons work in browsers that keep the clipboard
  from framed pages, such as the Claude app's built-in browser: the Shell writes the clipboard instead.
- Design shortcuts follow the physical key, so they work on any keyboard layout; Enter and Escape no longer end
  cropping or path drawing while you type in a field or compose with an input method.
- Property fields: font search works, Enter keeps focus, ⌘Z undoes, and starting a scrub first saves a number typed
  into another field.
- An image or video upload still lands on the right element when the artboard changed while it uploaded, and a file
  dropped where nothing takes it no longer replaces the editor.
- A component preview in a design system can no longer take focus away from the field you are editing before you use
  it.

## [0.9.2] - 2026-11-18

Install agent plugins from a prebuilt download and read release notes in DeepSeek Harness.

### Added

- GitHub Releases includes `open-artifact-plugins.zip` with Codex, Claude Code, Cursor, GitHub Copilot, Antigravity
  and the ChatGPT web connector. Download and extract the ZIP to install or upgrade without cloning or building.
- DeepSeek Harness shows release notes before you update and a What's New panel after updating. Select the installed
  version in the Open Artifact page footer to see the full changelog.

### Changed

- The installation guides explain how to move existing source-based installs to the release bundle or, for
  DeepSeek Harness, to the prebuilt npm package.

## [0.9.1] - 2026-11-18

Much smaller installs: the built-in types share one type server.

### Changed

- `@open-artifact/cli`, `dsh-open-artifact` and the agent plugins carry the type server once, in
  `vendor/type-server/`, instead of a whole copy (every editor included) in each built-in type; each type's
  `scripts/cli.mjs` runs the shared one. The npm packages go from 112 MB to 18 MB (330 MB to 50 MB unpacked), and a
  plugin folder from about 330 MB to 49 MB.
- Every release now has a CHANGELOG.md entry, which becomes its GitHub release notes; the publish workflow refuses a
  tag without one.

## [0.9.0] - 2026-11-18

One version for every package, with Docs and Sheets in every plugin.

### Added

- **Sheets**, a new artifact type: a workbook engine in Rust built as WebAssembly (`@open-artifact/wasm-sheets`),
  with `sheets-core` and `sheets-editor`.
- Sheets charts: Insert chart adds area, horizontal bar and scatter, exported to Excel as native charts; a chart's
  menu can change it to another kind that suits its cells, with no agent.
- **Docs**, a new built-in artifact type: a living document in tabs with headings, lists, tables, pictures, dates,
  mentions and dropdowns; suggested edits, comments and a version history per tab; imports Markdown, Word and PDF and
  exports Markdown, Word, PDF and HTML (`docs-core`, `docs-editor`, the docs type server and runtime doc API).
- Docs comments: the composer gets a "Send to agent" checkbox with an `@agent` tag.
- Every plugin's manifest and the marketplaces name Docs; the DSH skill knows the Docs type and vendors it; the npm
  CLI package lists Sheets.

### Changed

- The libraries, the CLI and `dsh-open-artifact` move to 0.9.0 together (`dsh-open-artifact` was 0.8.x, so the shared
  version starts above it), and the agent plugins' manifests follow.
- Docs tables fit the page: short cells stay on one line, columns hold while the caret is in a table, and a table cut
  off on the right is marked.
- Broader editing, comment and offline-recovery work across Docs, Sheets, Slides, Design, Design System and Whiteboard,
  with more editor tests.
- `publish-npm.mjs --claim` publishes a new package's staged version before trusting the workflow, since npm trusts
  only a package it has and refuses placeholder versions. `docs-core`, `sheets-core` and `wasm-sheets` get their first
  npm releases from the workflow.

### Fixed

- With six or more pages open on the daemon (easy in DeepSeek Harness), every other request queued forever and the
  Share panel stayed on "Loading...". The pages of an origin now share one library event stream (one holder elected
  with a Web Lock, messages passed on a BroadcastChannel); library reads time out after 15 s, and the Share panel's
  poll no longer piles up.

## [0.2.2] - 2026-11-17

`dsh-open-artifact` 0.8.2.

### Added

- Design System is a built-in type: every harness offers Design, Design System, Slides, Whiteboard and Data, and the
  skills and plugin descriptions name design systems.

### Changed

- A harness whose daemon is newer than the one running stops the old one and starts its own (connected harnesses
  reconnect), so upgrading a plugin brings its types and tools without stopping the daemon by hand.

## [0.2.1] - 2026-11-17

`dsh-open-artifact` 0.8.1.

### Fixed

- Design and Slides PNG, JPEG and PDF exports drew every `<img>` and CSS background picture blank; they now embed
  them again.
- Exported `<img>` pictures keep their `object-fit` and `object-position`, so cropped and stretched pictures are no
  longer letterboxed.

## [0.2.0] - 2026-11-17

`dsh-open-artifact` 0.8.0. The first release published from GitHub Actions.

### Added

- **Data**, a new artifact type: dashboards and reports from uploaded files, live queries on the owner's MCP
  connectors, and calculations, as plain HTML, CSS and d3 (`data-core`, `data-editor`, and the
  `open-artifact-data-rules` crate built as `@open-artifact/wasm-data-rules`). Every harness plugin ships it.
- `live-store`, the live document engine, taken out of `whiteboard-core` so Whiteboard and Data share it.
- An Antigravity plugin, with idle conversations woken for page comments through `agentapi send-message`.
- A Copilot CLI marketplace in `dist/plugins`, so Copilot installs its own plugin instead of the Claude Code one.
- Per-agent plugin install steps in the READMEs.
- npm publishing: `scripts/build-npm.mjs` stages the packages, `scripts/publish-npm.mjs` publishes them dependencies
  first, and the Publish to npm workflow runs on a `v*` tag by trusted publishing (OIDC). `--claim` sets the workflow
  as the trusted publisher of a package npm doesn't have yet.
- The focused view's Fill / Fit choice is kept across artboards and visits.

### Changed

- Idle Codex threads are woken for page comments (`codex queue`), and pages open in the agent app's own browser
  instead of a second copy in the computer's browser.
- Cursor gets page requests after each tool call (`postToolUse`), since it runs no session hooks on `--resume`.
- Copilot gets page messages in the prompt, which a resumed session keeps.
- The page says when an idle agent will not be woken (Cursor, Copilot, ChatGPT): comment cards and "Ask agent" toasts
  say the agent gets it on its next turn.
- One comment icon everywhere, and the whiteboard's foot toolbar reorganized with an "Ask <agent>" pill.
- The skill docs for Design, Design System, Slides and Whiteboard brought back to their original text, mapped to
  Open Artifact.

### Fixed

- Codex artifacts landed in the plugin's cache folder; they now go in the thread's folder.
- Cursor's auto-review blocked the agent's comment replies; the tools are marked local-only.
- The skill launcher no longer takes another agent's session id when an app is started from inside a Claude Code or
  Codex session.

## [0.1.0] - 2026-11-17

`dsh-open-artifact` 0.7.0. The initial version of Open Artifact (formerly baoyu-design), not tagged.

### Added

- Agent-agnostic artifact types (Slides, Design, Design System, Whiteboard) with their editors, the local daemon and
  Shell, and the `/open-artifact` skill.
- Plugins for Claude Code, Codex, Cursor, Copilot, ChatGPT and DeepSeek Harness.
- English and Chinese READMEs, under Apache-2.0.

[0.43.5]: https://github.com/openartifactsai/open-artifacts/compare/v0.43.4...v0.43.5
[0.43.4]: https://github.com/openartifactsai/open-artifacts/compare/v0.43.3...v0.43.4
[0.43.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.43.2...v0.43.3
[0.43.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.43.1...v0.43.2
[0.43.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.42.0...v0.43.1
[0.42.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.41.0...v0.42.0
[0.41.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.40.5...v0.41.0
[0.40.5]: https://github.com/openartifactsai/open-artifacts/compare/v0.40.4...v0.40.5
[0.40.4]: https://github.com/openartifactsai/open-artifacts/compare/v0.40.3...v0.40.4
[0.40.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.40.2...v0.40.3
[0.40.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.40.1...v0.40.2
[0.40.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.40.0...v0.40.1
[0.40.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.39.0...v0.40.0
[0.39.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.38.1...v0.39.0
[0.38.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.38.0...v0.38.1
[0.38.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.37.1...v0.38.0
[0.37.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.37.0...v0.37.1
[0.37.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.36.0...v0.37.0
[0.36.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.35.0...v0.36.0
[0.35.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.34.2...v0.35.0
[0.34.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.34.1...v0.34.2
[0.34.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.34.0...v0.34.1
[0.34.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.33.1...v0.34.0
[0.33.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.33.0...v0.33.1
[0.33.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.32.1...v0.33.0
[0.32.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.32.0...v0.32.1
[0.32.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.31.4...v0.32.0
[0.31.4]: https://github.com/openartifactsai/open-artifacts/compare/v0.31.3...v0.31.4
[0.31.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.31.2...v0.31.3
[0.31.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.31.1...v0.31.2
[0.31.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.31.0...v0.31.1
[0.31.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.30.0...v0.31.0
[0.30.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.29.0...v0.30.0
[0.29.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.28.6...v0.29.0
[0.28.6]: https://github.com/openartifactsai/open-artifacts/compare/v0.28.5...v0.28.6
[0.28.5]: https://github.com/openartifactsai/open-artifacts/compare/v0.28.4...v0.28.5
[0.28.4]: https://github.com/openartifactsai/open-artifacts/compare/v0.28.2...v0.28.4
[0.28.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.28.2...1b5e3916
[0.28.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.28.1...v0.28.2
[0.28.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.28.0...v0.28.1
[0.28.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.27.0...v0.28.0
[0.27.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.26.3...v0.27.0
[0.26.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.26.2...v0.26.3
[0.26.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.26.1...v0.26.2
[0.26.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.26.0...v0.26.1
[0.26.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.25.4...v0.26.0
[0.25.4]: https://github.com/openartifactsai/open-artifacts/compare/v0.25.3...v0.25.4
[0.25.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.25.2...v0.25.3
[0.25.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.25.1...v0.25.2
[0.25.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.25.0...v0.25.1
[0.25.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.24.0...v0.25.0
[0.24.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.23.0...v0.24.0
[0.23.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.22.0...v0.23.0
[0.22.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.21.2...v0.22.0
[0.21.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.21.1...v0.21.2
[0.21.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.21.0...v0.21.1
[0.21.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.20.0...v0.21.0
[0.20.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.19.3...v0.20.0
[0.19.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.19.2...v0.19.3
[0.19.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.19.1...v0.19.2
[0.19.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.19.0...v0.19.1
[0.19.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.18.0...v0.19.0
[0.18.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.17.0...v0.18.0
[0.17.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.16.3...v0.17.0
[0.16.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.16.2...v0.16.3
[0.16.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.16.1...v0.16.2
[0.16.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.16.0...v0.16.1
[0.16.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.15.0...v0.16.0
[0.15.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.14.7...v0.15.0
[0.14.7]: https://github.com/openartifactsai/open-artifacts/compare/v0.14.6...v0.14.7
[0.14.6]: https://github.com/openartifactsai/open-artifacts/compare/v0.14.5...v0.14.6
[0.14.5]: https://github.com/openartifactsai/open-artifacts/compare/v0.14.4...v0.14.5
[0.14.4]: https://github.com/openartifactsai/open-artifacts/compare/v0.14.3...v0.14.4
[0.14.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.14.2...v0.14.3
[0.14.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.14.1...v0.14.2
[0.14.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.14.0...v0.14.1
[0.14.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.13.0...v0.14.0
[0.13.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.12.5...v0.13.0
[0.12.5]: https://github.com/openartifactsai/open-artifacts/compare/v0.12.4...v0.12.5
[0.12.4]: https://github.com/openartifactsai/open-artifacts/compare/v0.12.3...v0.12.4
[0.12.3]: https://github.com/openartifactsai/open-artifacts/compare/v0.12.2...v0.12.3
[0.12.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.12.1...v0.12.2
[0.12.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.12.0...v0.12.1
[0.12.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.11.0...v0.12.0
[0.11.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.10.0...v0.11.0
[0.10.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.9.2...v0.10.0
[0.9.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.9.1...v0.9.2
[0.9.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.9.0...v0.9.1
[0.9.0]: https://github.com/openartifactsai/open-artifacts/compare/v0.2.2...v0.9.0
[0.2.2]: https://github.com/openartifactsai/open-artifacts/compare/v0.2.1...v0.2.2
[0.2.1]: https://github.com/openartifactsai/open-artifacts/compare/v0.2.0...v0.2.1
[0.2.0]: https://github.com/openartifactsai/open-artifacts/compare/a6cd3e3...v0.2.0
[0.1.0]: https://github.com/openartifactsai/open-artifacts/commit/a6cd3e3
