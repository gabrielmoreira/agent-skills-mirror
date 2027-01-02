# Artifact types overview

[中文](artifact-types.zh-CN.md)

Open Artifacts ships with **9 built-in artifact types**. Each type combines a plain on-disk storage format, a dedicated interactive web editor, comment anchoring, version history, export pipelines, and a self-contained skill (`artifact-types/<type>/SKILL.md`) that teaches any AI agent how to author and revise it. The exception is `page`: a free HTML page the agent writes whole, with no editor or exports of its own.

A [template](templates.md) builds on one of these types: a weekly report, a deck in your company's look, a digest of a
podcast. What it makes opens in that type's editor, with all its edits and exports; the template adds the steps your
agent follows, the style it keeps and sometimes the first content. You can make one from a sentence, and share it as a
`.zip` file or from a GitHub repository.

[Renaming an artifact](library.md#rename-an-artifact) updates the name saved by its editor. For a `page`, a library
rename leaves the HTML intact. Editing the page's `<title>` gives it a new name.

## All 9 built-in types at a glance

| Type ID | Guide | Best for | Storage & folder marker | Imports | Exports | Uses Design System |
| --- | --- | --- | --- | --- | --- | --- |
| `slides` | [Slides](types/slides.md) | Presentations, pitch decks, talks, review decks | Project files (`project/deck.json`) | PowerPoint (`.pptx`), PDF, images, video, audio, fonts; a slide deck shared on claude.ai, from its link | PDF, PPTX, HTML (with slide range), PNG from **Download** | Yes |
| `design` | [Design](types/design.md) | UI screens, landing pages, app mockups, clickable prototypes, posters, print pieces | Project files (`project/canvas.json`) | Images, video, fonts, CSS/JS; a design canvas shared on claude.ai, from its link | PNG, JPEG, PDF, HTML (+ Figma capture, Entire project (.zip), split into numbered zips when large) | Yes |
| `design-system` | [Design System](types/design-system.md) | Searchable brand books, theme tokens, typography, live HTML pages, component previews, grouped assets | Project files (`project/design-system.json`) | Codebases, design files, brand assets, supported public design-system links | Install in other types (`tokens.css`, `manifest.json`, `api/`) or download the folder as ZIP | — (is the source) |
| `whiteboard` | [Whiteboard](types/whiteboard.md) | Brainstorms, retros, flowcharts, architecture diagrams, mind maps, workshops | Live doc store (`db/board/meta.json`) | Images, SVGs, embeds | PNG, animated GIF and MP4 video of flowing arrows (+ `.zip` archive) | No |
| `sheets` | [Sheets](types/sheets.md) | Budgets, trackers, schedules, record tables, financial models with live formulas | Workbook edit log (`sheet/sheet.json`) | CSV | XLSX, CSV (+ `.zip` archive) | No |
| `data` | [Data](types/data.md) | Live dashboards, KPI scorecards, embeddable interactive charts, recurring reports and scroll stories | Live doc store (`db/dash/meta.json`) | CSV, TSV, JSON, text, Excel (converted), live MCP connectors | PDF, HTML, JSON (+ `.zip` archive) | Yes |
| `docs` | [Docs](types/docs.md) | Proposals, specs, plans, reports, handbooks, memos, meeting notes | Tabbed block/char store (`doc/doc.json`) | Markdown, text, Word (`.docx`), PDF | Markdown, plain text, Word (`.docx`), PDF, HTML (+ `.zip` archive); **Copy HTML** on a site or shared copy; [sent](send.md) to WeChat drafts, Feishu, Google Docs or your blog | No |
| `motion` | [Motion](types/motion.md) | Animated stories, continuous software demos, launch videos, explainers, title cards and GIFs | Live doc store (`db/film/meta.json`) | Images, fonts, narration, sound effects, video, film source ZIP, optional screen and camera recording | MP4 and GIF, optionally MOV, standalone HTML and source ZIP with SRT | Yes |
| `page` | [Page](types/page.md) | Small interactive pages no other type fits: widgets, tools, calculators, mini games, explainer pages, polls and checklists; a web page translated, rebuilt or copied from its URL | The folder itself (`index.html`, capabilities in `.artifact.json`) | Any files the page loads; a page shared on claude.ai, from its link; a web page mirrored from its URL on this computer (`capture`) | Its [article part](send.md#send-a-page) to WeChat drafts (publishes to a Node or Cloudflare site) | No |

A `page` that declares no export formats of its own can still be saved as a PDF, with the print dialog, or as Markdown.

To start from a PowerPoint file or a PDF, drop it into an empty [Slides deck](types/slides.md). PowerPoint layouts can be reused. Each PDF page becomes an image. Choose **Import the rest** with the same file to finish a partially saved import. Editable PowerPoint can retain timed builds, and offline HTML plays styled transitions.

On a Design page with many artboards, click a preview to load that artboard first. To save a single element, select it in Layers and use **Properties → Export**. Choose PNG to keep transparency. To preview a saved artboard offline, download HTML by its title, unpack the ZIP and open the `.dc.html` file.
Turn on **Canvas FPS** in the zoom menu to check canvas redraws and the longest frame gap while panning or zooming.

In Design, use the floating toolbar to format text and **Properties → Tweaks** to preview effects on a selected element. You can zoom and pan while a prototype runs. In a [multi-screen prototype](types/design.md#multi-screen-prototypes), edit screens separately and play the whole flow from Main. Design also supports area comments that follow the reviewed part of a layout and tell your agent which elements were inside.

In Design, Whiteboard, Slides, Sheets and Docs, pinching over the toolbar zooms the content by default, even in comment mode. The tools stay the same size.
Motion can also play a set of timed title cards or trace a route on a turning globe. When enabled, microphone cleanup works locally on new recordings.

In Motion, pinch over the timeline or the versions grid to zoom that view. The title bar in these editors ignores pinches.

In Motion, use the scene cards below the picture to find a shot: press or drag on them to move the playhead. Dragging also selects a stretch to comment on or loop. Open comments stand over them as pins. The editing tools sit below the timeline.
Open **Version history** from the top bar to preview earlier cuts. Restoring one creates a
new version. On a Page, the owner's sharing settings also apply to the page's built-in agent and download tools.

### Making one without an agent

The home page's **New** menu offers every built-in type (Open Artifacts Desktop's home tab groups them by how they
start). Picking one makes an untitled artifact of that type and opens it.
Docs, Sheets, Whiteboard, Slides and Design System start right away: the artifact gets its type's starting files and
opens in its editor, so you can write it yourself; on a Design System's welcome page, **Start by hand** goes to its
sections to add colors, type and spacing. In the empty Motion editor you can start with a title, shape,
video or recording. You can also ask an agent to build the film. Design, Data and Page need an agent to
get started.
Write what it should be in **What should it be?** (its subject, content, audience, brand), then pick who builds it
under **Hand it to an agent** and click **Hand over**: a session that is online now in one of your agent apps, or a
**New session** in an agent app that can start one: a connected app such as DeepSeek Harness, or Antigravity while it is running. For a new session, where the app lists its models, you also pick the model and its reasoning effort under the picker (an app lists an effort only when it has one): it starts on the app's default (**Default model**, which leaves the choice to the app, when the app names none), and your last choice for that app is kept for the next time. That session gets what you wrote and the artifact, the page
says it has it, and the artifact shows there as soon as its first file is written. The Ask pane opens beside the page
by itself (close it and it stays closed). While no session owns the artifact, its message box hands over too: the
same picker is under it, **Hand over** takes the place of **Send**, and what you write there goes to the session you
pick with the artifact (the Enter key does the same). That holds for a written artifact no session owns as well.
The picker also lists, under **Recent sessions**, sessions you used lately in an app the daemon can wake through its
own command line, such as your Antigravity conversations while Antigravity is running: one you pick there is sent a
message to take the artifact over, and owns it once the app takes that message. Once
a session has it, the pane is where you follow the agent and say more. Beside **Send** the same picker says who gets
what you send: it starts on the artifact's current session, and you can pick another session or a new one instead,
which moves the artifact there (useful when the session that had it is gone). With no session online, start one
in an agent app and paste the prompt under the picker into it (**Copy**): what you wrote goes before it. With nothing
written and nothing in the title, the agent asks you what it should be first.
An empty artifact of a type that starts right away also shows **Start blank** in the Shell, which keeps the
artifact's owner. Types made on this computer (templates) are in the same menu, under **Templates**, and on the line of
templates over your artifacts; they open empty for an agent like Design. Whatever you
make on the home page belongs to no agent session until one takes it over.

## Which type should I choose?

For a slide review, open [Slides](types/slides.md), choose **Check layout** from the zoom menu and select a finding to see it in context. Copy a slide link to keep a comment pointed at the same page after a reorder.

Both users and agents can use these rules to pick the right type quickly:

- **Slides vs. Docs**: Choose **`slides`** when presenting in stages on a fixed 16:9 or 4:3 screen with speaker notes and builds; choose **`docs`** for long-form reading, multi-tab plans/specs, tracked suggestions, or exporting to Word/Markdown.
- **Design vs. Whiteboard**: Choose **`design`** when visual craft, pixel-accurate UI layout, typography, clickable prototypes, or print/export fidelity matters; choose **`whiteboard`** for spatial brainstorming, stickies, flowcharts, architecture sketches, and freeform team collaboration.
- **Data vs. Sheets**: Choose **`data`** for executive dashboards, custom d3 charts, narrative scroll stories, or live queries against MCP data connectors; choose **`sheets`** when people need a grid of cells, spreadsheet formulas, tables with filters, dropdowns, or an Excel (`.xlsx`) workbook.
- **Motion vs. Slides**: Choose **`motion`** when time, motion choreography, music/voiceover, and exporting an MP4 or GIF is the point; choose **`slides`** when a human speaker drives the pacing slide by slide.
- **Page last**: Choose **`page`** only when none of the above fits: a small interactive thing (a tool, a calculator, a mini game, an explainer page) the agent writes as one HTML page, with the runtime capabilities it declares. A web page you give by URL to translate, rebuild or copy is a `page` too: the agent carries over its own pictures, SVGs, fonts, stylesheets and scripts rather than redrawing them.
- **Design System first**: If you have brand guidelines, a product codebase, or recurring visual deliverables, build a **`design-system`** first—then **`design`**, **`slides`**, **`data`**, and **`motion`** can install and reuse its exact colors, typography, fonts, and components.

> **For agents:** If the user does not specify a type word after `/open-artifacts`, call `Artifact {action: "quickstart", intent: "<what they asked for>"}`. When the request names a type exactly, the daemon answers that type, with `related` artifacts (such as existing `design-system` folders) you can reuse. Otherwise it answers a `catalog` with one line per installed template and type: choose the line that fits and call quickstart again with its id as `type`.

## How artifact types store data (for agents & developers)

Open Artifacts uses three storage styles, plus the free page—knowing which style a type uses tells you immediately how agents read and write it:

1. **Project files (`slides`, `design`, `design-system`)**
   - Content lives as human-readable files under `<root>/project/` (index JSON + HTML/CSS/Markdown/tokens).
   - Agents write files directly into `<root>/project/` with their normal file tools (or `Artifact {action: "publish", url, files}`), and validate with `Artifact {action: "call", url, name: "check"}`.
   - Design components can [receive props and child content](types/design.md#passing-data-and-content-to-a-component) from another artboard.
2. **Live JSON document store (`whiteboard`, `data`, `motion`)**
   - Content lives as small JSON documents under `<root>/db/<collection>/<id>.json`, synced in real time via `@openartifactsai/live-store`.
   - Agents read and write through `ArtifactData` (`get`, `list`, `query`, `set`, `update`, `delete`, `str_replace`, `batch`) under a host, or `open-artifacts read-db` / `write-db` standalone.
3. **Structured operational stores (`sheets`, `docs`)**
   - Content is maintained as structured revisions/operations (`sheet/edits.jsonl` for Sheets; block & character-ID trees in `doc/` for Docs).
   - Agents never edit the JSON files by hand; instead they call type actions via `Artifact {action: "call", url, name: "read" | "update" | "batch" | ...}` (or standalone `open-artifacts read` / `update` / `batch`).

4. **A free page (`page`)**
   - The folder itself: `<root>/index.html` is the page, written whole by the agent, with files beside it. It has no editor of its own; it keeps data through the runtime capabilities it declares (`db/`, `_blobs/`, `comments.json`).
   - Agents write `index.html` with their file tools (or `Artifact {action: "publish", url, files}`) and declare capabilities with `publish`'s `capabilities` argument.
   - Declare `comments` to let people place a comment by clicking or pressing Tab and Enter. A page that draws its
     own content can place pins for [threads and drafts](types/page.md#where-a-comment-is).
   - Give text fields stable `id`s so a [live update](types/page.md#key-features) can keep the draft and selection in the focused field.
   - With `camera`, `microphone` or another device declared, the page uses it once the person allows it ([Page](types/page.md#key-features)).

All types share `<root>/_blobs/` (content-addressed uploads via `upload`), `<root>/comments.json`, and `<root>/history/`.

A comment or reply written in the page holds up to 4,096 bytes of UTF-8 (`COMMENT_TEXT_BYTES`, the limit claude.ai’s
comment boxes use; about 1,300 Chinese characters). Typing and pasting stop at 4,096 characters; a longer comment in
bytes is not sent: the page says “That comment is too long.” and keeps the draft. Docs comments count characters
instead, with a counter under the box (4,000), and are refused the same way when they are over 4,096 bytes. Docs’ Ask
Agent posts a comment, so it takes what a comment takes, `@Agent ` included. You can also paste an image from your
clipboard directly into a comment or reply box (including on `page` artifacts) as a reference screenshot: it is saved
under `_comments/` alongside the thread and passed to the agent when you send the comment.

An editor’s own Ask field (Slides, Design, Design System, Whiteboard, Sheets, Data) takes what the Shell’s Ask takes:
8,000 bytes of UTF-8 after trimming (about 2,600 Chinese characters). A longer request is not sent: the page says
“That’s too long to send.” and keeps the draft. A request that fails keeps its draft too. The words are never cut, and
neither is what the editor adds after them (the selection, the slide). The whiteboard’s cursor chat is a short bubble
and stops at 500 characters. What you send from such a field also shows in the Shell’s Ask pane, in your words, with the
agent’s reply under it. Requests from buttons, such as **Ask agent to fix**, are not listed there, and a comment’s reply
stays in its thread.

In the Shell’s Ask pane, press **Enter** to send or hand over, and **Shift+Enter** or **Alt+Enter** (Option+Enter on
Mac) for a new line. Add up to 4 images to a message (PNG, JPEG, GIF or WebP, at most 20 MB each) with the image
button, by pasting, or by dropping them on the box; a message with images needs a few words too. The agent gets each
image as a file on this computer, and your message in Ask history names them. Images are offered on this computer’s
Shell only, not on a cloud host. Drag the pane’s left edge to make it wider or narrower (360 to 720 pixels, at most
three quarters of the window), or focus the edge and use the arrow keys (Shift for bigger steps), **Home** and
**End**; double-click it to go back to the first width. The width is kept for every artifact. Hiding the pane keeps
your draft along with the session, app, model and reasoning effort you picked. If your choice becomes unavailable,
pick again before sending. Reopening the pane while a hand-over is in progress lets you keep writing, and sending
stays disabled until the hand-over finishes. Refreshing the page or switching artifacts clears the draft.

When you hand an empty artifact to a local session, the agent gets your brief and instructions for taking over.
Your message in Ask history shows just the brief, even in a new tab.

### Resizing a comment box

Drag the left or right edge of a comment box to make it wider or narrower, on the artifact or beside **All comments**.
The other edge stays where it is, and **Esc** during the drag puts the box back. With the keyboard, move to the edge with
**Tab** and use the left and right arrow keys (Shift for bigger steps). A box gets no narrower than it first was, and
every comment box opens at the width you left, in other artifacts and on your next visit too. A touch screen has no
edges to drag, and the comments beside a doc keep the width of its margin.

A new comment's **Send to** box starts the way you last left it (in Sheets, the way you last left it in that spreadsheet).
Taking the agent out of one comment with Backspace, or picking a session from the menu below, changes that comment only.

### Choosing who gets a comment

In every type, the agent's name beside **Send to** in a comment, a reply or an edit is a menu. It lists the session that
has the artifact now, the other sessions on this computer, and your agent apps for a new session. Picking one checks
**Send to** and, for a new session of an app that lists its models, lets you pick the model beside the note under the box.
Nothing changes until you send the comment.

- **An artifact is with one session at a time.** Sending moves the whole artifact, not just this comment: the comments
  that still wait go along, later ones go there too, and the session it leaves gets nothing more from the page. To move
  it back, pick that session the same way.
- **Some apps start by themselves, others need one Return.** An app that cannot be started from outside, such as Claude
  Desktop or Codex, opens with the message typed in: press Return there once. Until it takes the artifact, the comment
  says it is waiting, with **Open it again** and **Choose another**.
- **When it does not work**, the comment is not sent: your words stay in the box with the reason under it, and the artifact
  stays where it was. Send again, or pick another.

For a comment already written, use the same menu in the card's header: pick a session and send, with or without words of
your own. **Send all** in the All comments panel has it too. The menu is for your own artifacts on this computer; it is
not on a site, a shared page or a snapshot.

### Editors that use your own AI model

A built-in editor can ask the model sources you set up on this computer (the Shell's AI models panel), the same way a
page does. Sheets offers **Suggest tools** in a cell’s right-click menu to recommend formatting that you choose to apply.
It can also ask for formulas, conditional formatting rules and charts
from words, version summaries, and the descriptions of charts in an exported `.xlsx`. The first ask that you make
opens the Shell's consent dialog, where you pick a source and allow the artifact (or its type, or every artifact);
exporting an `.xlsx` with charts asks in that dialog too, without calling a model. Asks the editor makes in the
background never open the dialog: they wait until the artifact is allowed. The Shell's AI badge counts the calls.
A guest's editor does not ask, and neither does one on a site set to `OA_SAMPLE=off` or in an older Open Artifacts. On
a site the editor uses the viewer's own key, added in the same dialog and kept in their browser
([Hosting](hosting.md#pages-and-editors-that-ask-a-model)).

### Sound, pictures and video from your sources

Every type on this computer can use speech, transcripts, pictures, music, sound effects and video clips made by the
sources you set up in **Settings → Models** (or with `open-artifacts media`). Whenever an agent gets a type's instructions (it creates an
artifact, takes one over, or reads the type), they start with a short section on what it can generate now, one line
per kind, and the answer carries the same as a `media` field. No type has to declare anything for it, and a type that
runs on another computer gets none: media is made on this computer only. The agent calls the artifact's `media` action, and the
files are kept as the artifact's uploads. A tool its own app has built in comes first (your source for what that tool
cannot do, unless you want a kind always from your source); with neither, it uses another tool of its own, or does
without: words on screen in a film, a drawn picture or none in the others ([Media](settings.md#media-sound-pictures-and-video)).

Each built-in type's instructions say what it uses each kind for: Motion records voice-over and transcribes
recordings; Slides, Docs, Design and Whiteboard make a picture where the content needs one; and any type can turn a
recording or a video into text first, then into its content. Music, sound effects and video clips come the same way:
Motion lays music under a film as its bed, puts a sound effect on a cue the score has no sound for and places a
generated shot like footage; Page plays them; Slides and Docs show a short clip where a slide or the text needs one. A
video takes minutes and is answered as a task. A type's `"media"` in `artifact-type.json` (Motion's is
`["speech", "transcript", "image", "music", "sfx", "video"]`) decides nothing about what it may use: it puts those kinds first in the section, and
**Settings → Models** lists the type under each of them.

### Export

**Export** is at the foot of the Share panel. It lists one row per format, with **More formats** for the rest (**Whole
folder (.zip)** among them). Pressing a row exports with the usual setting; when a format has several (the paper of a
PDF, the fonts of a PowerPoint file, which artboards to save), the row says which one it uses and the arrow at its end
opens the list. For a doc, the page also has the places you can [send it to](send.md).

### Where an export is saved

On a live site, turning off viewer exports removes **Export** from Share and the editor's export controls for
viewers. The built-in tools check permission before rendering and again before handing over the file or printing.
This covers Page SDK downloads and printing. The browser's own commands and screenshots remain available.
On a local network, a guest cannot write to the host computer's Downloads folder.

An export you start in a page (a PowerPoint file, an image, a video, a Word file) goes to the device you are looking at.

| Where the page is open | The file goes to |
| --- | --- |
| A browser on the computer that runs Open Artifacts | That computer's Downloads folder. |
| An agent app's own view of the page | The same folder, and the app is told the path: such views often drop a download without a word. |
| A browser on another device (Open Artifacts on a server, reached through a forwarded port or a proxy) | That browser's own download, in the folder and by the rules the browser is set to. |
| A site, or a link someone shared with you | Your browser's own download. |

Open Artifacts tells another device by what is certain: the computer that runs it has no screen (Linux without a
display), the browser runs on another operating system than that computer, or the page's address is not that
computer's own (`127.0.0.1`, `localhost`). The same system on both ends of a tunnel shows none of these: start the
daemon (or the agent app that starts it) with `OPEN_ARTIFACTS_DOWNLOADS=browser` there, and every export is the
browser's download. `OPEN_ARTIFACTS_DOWNLOADS=folder` keeps every export in the computer's Downloads folder instead.
An export an agent makes (`export`, a snapshot) is not a page's: it goes where the agent says.

## Cross-type workflows

- **Design System → Design / Slides / Data / Motion**: Create a brand kit once (`design-system`), then tell your agent *"use our Acme design system"* when making a UI mockup, pitch deck, dashboard, or launch animation. The agent installs the system's tokens, fonts, and (for Design) live component bundles so the editor's color/type pickers reflect your brand.
- **Templates**: Turn a way of working into a template on top of any type above. Say in a sentence what each artifact
  should be (`/open-artifacts new-template`, or **Make your own template** in the home page's **Templates**), and your
  agent writes the template, checks it and makes one example. Share it with **Export** (a `.zip` file) or from a GitHub
  repository; others install it with **Install type** or `open-artifacts types install <file | folder | owner/repo[/path]>`.
  See [Templates: make, share and install](templates.md).
- **Your own types**: Because each type is a self-contained folder with `artifact-type.json`, you can make your own: `open-artifacts types new <id>` (or **New type** in the home page's **Settings → Types**) writes one that works as is, `open-artifacts types from <page artifact | saved page>` turns a page (or one saved from claude.ai) into one, and `open-artifacts types check` says what is wrong. A project's types are limited (like an installed type's) until you trust the project; you can turn any type off. `open-artifacts types publish <id>` puts a type of your own on a Node site, so artifacts of it publish there. See [Making your own artifact types](custom-types.md). Agents discover everything available via `Artifact {action: "list", scope: "types"}`.

## Detailed guides by type

- [Slides](types/slides.md) — Flexible-ratio decks, native editable charts, structured diagrams, Animate & Layers tabs, rulers/guides, rich speaker notes, PowerPoint/PDF import, presenter mode, polygon clips, PDF/PPTX/HTML export
- [Design](types/design.md) — Group live artboards, find and replace names and text across pages, preview videos, search prototype screens and export for screen or print.
- [Design System](types/design-system.md) — Brand book, multi-theme tokens with contrast checks, live component previews, asset groups
- [Whiteboard](types/whiteboard.md) — Shared infinite board with stickies, shapes, arrows, ink, tables, live embeds and cursors. Use **List** on the floating toolbar to add or remove bullets and numbering. Draw with a crayon, chisel marker or watercolor brush using pressure and tilt, mark up a single layer, change fills and hide or clear edits. Each tab remembers its open page and view on reload. Paste to replace an item, set a minimum row height by resizing a table, or ask for a layered illustration with posed figures.
- [Sheets](types/sheets.md) — Multi-sheet workbook with Rust/WASM formula engine, tables, charts, interactive panels, XLSX/CSV
- [Data](types/data.md) — Trace metrics, link to charts, ask about cells, follow collaborators and remix reports
- [Docs](types/docs.md) — Living documents with a tab and heading outline, document themes, a floating formatting toolbar, cropped pictures, draggable rows and columns, whole-table copying as Markdown or PNG, smart chips, tracked suggestions, editable charts and captions, SVG and Mermaid diagrams, decks, boards and dashboards shown live in the page, edits kept and merged after the connection drops, writing and review tools, Word/PDF import & export
- [Motion](types/motion.md) — Animate controls with keyframes, edit and narrate scenes, group alternate cuts and export a scene or a whole film.
- [Page](types/page.md) — A free HTML page the agent writes, with the runtime capabilities it declares (database, uploads, comments, live messages, a model, connector tools). It can update data without reloading the page. On this computer it can also show another artifact, or one part of it, live in one of its elements
