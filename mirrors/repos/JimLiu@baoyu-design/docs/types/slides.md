# Slides

[中文](slides.zh-CN.md) · [All artifact types](../artifact-types.md)

**Slides** creates editable 16:9 (`1920×1080`) or 4:3 (`1440×1080`) presentation decks stored as plain local HTML/CSS/JSON files. Use it for pitch decks, talks, product reviews, training decks, or any presentation you want to arrange, edit in place, rehearse with speaker notes, present full screen, and export.

> **When NOT to use Slides:** Don't use it for long-form reading documents (use [Docs](docs.md)) or a one-off single-file HTML page.

## Key features

- **Direct slide editing**: Retype text, move/resize elements, tweak typography and colors, and reorder slides in the slide rail or section overview.
- **Move around**: On the Canvas view, scroll or swipe with two fingers to pan and **⌘ + scroll** (Ctrl + scroll) or pinch to zoom at the pointer; on one slide, **⌘ + scroll** or pinch zooms the slide. On the Canvas view, and on a slide zoomed in past the window, drag with the **right** or **middle** mouse button (or hold **Space** and drag on the slide) to pan; a right-button drag leaves the selection alone and opens no menu, while a right-click without moving still opens the menu. To zoom with the plain wheel instead, which suits a mouse, turn on **Scroll to zoom** in the **View** menu (on the Canvas view): the wheel on the Canvas view then zooms at the pointer without ⌘, and you pan by dragging. Content that scrolls by itself still scrolls. On a trackpad, two-finger scrolling zooms too while it is on. The choice is kept in this browser and shared by the design canvas, the whiteboard and the slides Canvas view.
- **Editable diagrams** support labels inside shapes and curved lines attached to boxes. Drag a connected box and the line follows it.
- **Interface language** comes from the host or a URL option such as `?lang=pt-BR` for Brazilian Portuguese or `?lang=zh-Hans` for Simplified Chinese. Slides has 34 translation packs and falls back to English. Changing the interface leaves the deck text, language and writing direction alone.
- **Structured sections & outline**: Organize slides into named sections with descriptions visible in the overview grid.
- **Speaker notes, builds & transitions**: Add per-slide speaker notes (`<aside>`), step-by-step element builds, and slide transitions.
- **Presenter mode** supports full screen, this window, or a separate presentation window, with keyboard navigation and optional speaker notes.
- **Text styles**: the Theme panel lists every text style the deck uses (its font, weight and size, with how many texts use it). Change a style's font, weight, size, line height or letter spacing there and every text in that style changes with it.
- **Design systems**: the Theme panel lists each design system installed in the deck and how its copy compares with the system it came from (**Up to date**, **Behind source**, **Installed copy missing** or **Source not found**). The deck keeps its own copy, which never changes by itself; **Sync**, for the deck's owner and editors, copies the changed files again. Someone who cannot open the system sees **Source not found**; where they can, its name links to it.
- **Design System integration**: Install a [Design System](design-system.md) artifact so its brand colors, text styles, and font files appear in the editor pickers and slides stay on-brand.
- **Custom fonts & media**: Load Google Fonts or uploaded font files (`.woff2`, `.woff`, `.ttf`, `.otf`), plus uploaded images and video clips (`.mp4`/`.webm`).
- **Languages & right to left**: A slide names its language (`lang`), and a heading or paragraph in another language keeps its own, so it is read and exported correctly. Arabic, Hebrew, Persian and Urdu slides run right to left (`dir="rtl"`), on the stage and in PowerPoint.
- Select a picture or drawing and open **Alt text** in Properties. Mark it **Decorative** to let screen readers skip it. Clear the mark to recover the earlier description, even after reopening. On replacement, check any retained description against the new picture.
- **Polygon clipping** supports arbitrary polygons on panels and photos with px, percentage and mixed `calc()` coordinates. Simple panels and photos export as editable PowerPoint shapes and pictures.
- **Collaboration & history**: Pin comments directly onto slides, or draw on them, send threads back to your agent, and browse/restore version history. In comment mode (the **Comment** button's menu also offers **Mark…**) a toolbar takes the bottom bar's place: **Comment** (click something, or drag across an area), **Pen**, **Shapes** (line, arrow, rectangle, ellipse and numbered steps; the keys L, A, R and O, P for the pen, T for text, V back to picking), **Text**, then, once a tool is in hand, a colour and a width (so you can choose the ink before you draw) and **Write comment**, and while there is anything to undo, undo and redo (⌘Z, ⇧⌘Z; Ctrl+Y on Windows) and **Clear all**. A pen click leaves a dot. Enter with a shape tool adds that shape in the middle of the view, and Step or Text puts a stamp or a label there; the arrow keys move the selected mark (one undo step however long you hold them). On a narrow window the tools fold into one menu. The toolbar is one Tab stop: the arrow keys, Home and End move along it. From the toolbar the tool keys, undo and redo, Delete and Esc work as they do on the page; Esc closes an open menu first. With a finger, a second finger resting on the screen does not spoil the stroke. A mark you draw stays selected: drag it, pull its handles (Shift keeps a square or a 45° line), bend an arrow, or press Delete. **Write comment** opens the comment with the marks (it says how many), beside the marks rather than over them where there is room; post it with words or with the marks alone. A comment on an element can take marks too (**Add marks**, at the top right of the comment box). Leaving comment mode with marks or words not posted asks first, naming what would be lost (**Keep editing** or **Discard**). **Discard** drops the marks and the words written with them, so the next comment starts empty; a comment set aside on its pencil pin keeps its words. From the keyboard, F6 goes from the slide to the annotation toolbar (Tab gets there too, through the things on the slide); the arrow keys move along it to **Write comment**, Return puts the keyboard in the comment's field, Escape there closes the comment and comes back to the toolbar, and F6 on the toolbar goes back to where you were. Each thread has a number on its pin, its card and in **All comments**, where a thread with marks shows a thumbnail. Opening it draws its marks again where they were, following the element they were drawn round; if that element is gone, the card says the place may have changed. Dragging a comment's pin to another spot moves the comment and leaves its marks where they were drawn. The card always shows that picture as an attachment under the comment (a reply with marks shows its own); click it to see it full size. If the picture can't be taken, choose **Try again** or **Post without picture**. Your agent receives the number, the place (the element's id and its box on the slide), the marks in words and the picture. The **People here** card appears beside **Download** only while another person has the deck open. Click their avatar to open the follow menu.
- **Exports**: Export to **PDF**, **PowerPoint (`.pptx`)**, standalone **HTML**, or **PNG** images from **Download** or **Share → Export**, or **Print…** one slide to a page.

## How to use (for users)

### Create a deck
```text
/open-artifacts slides a 6-slide investor pitch for our developer tool
/open-artifacts slides a 10-slide Q3 engineering review in 4:3 using our Acme design system
```

Or start with no agent: on the home page, click the **Slides** tile under **Make something new** (rename it later from its card). A deck with no slides opens on **Start your deck**: choose a first slide (Title, Bullets, Image + caption, Blank, or a design system's own), or ask the agent. While that is the deck's only slide, a **Change layout** row under it swaps it for another layout and keeps what you typed into its first text. Ask the agent then and it fills in your slide, keeping the heading you typed. What you **Send to agent** waits until a session takes the deck.

### Edit, review & export
- **Direct edits**: Click text to edit inline, rearrange slides in the left rail or section overview, and open speaker notes at the bottom.
- **Where things are**: the left rail is headed by **+** (Add slide) and **View**; **Download**, **Present**, the properties toggle and the zoom share a card at the top-right. The bottom toolbar inserts text, **Media** (an image, a video clip, or a link to a YouTube, Vimeo, Loom or Google Drive video), a table or a shape (the button adds the last shape used; its arrow lists them all), and its **Comment** button (or **C**) turns comment mode on with the **All comments** panel at the right, the stage narrowing beside it. The arrow keys step to the previous or next slide, as do the arrows beside the zoom, which show where you are (`3 / 12`). **⇧⌘0** switches between the slide and the Canvas view. **⌘/** (or **?**) lists the keyboard shortcuts; its **Single-key shortcuts** switch turns off the keys that work without ⌘ or Ctrl.
- Press **⌘F** or **Ctrl+F** to search this slide or the whole deck. Include **Notes** or match case when needed. In an editable deck, replace one match or all of them. One Undo reverses the batch.
- Open **Check layout** from the zoom percentage menu. Select an item to jump to the slide. Check whether overlaps are intentional and adjust text that runs off the slide or lacks contrast.
- Double-click a shape to type a label. Drag either end of a connector to a target. On a straight line, drag its middle handle to make a curve. Use **Tab** and **Shift+Tab** while editing a list to change the level of a step and its children.
- Paste a block of spreadsheet cells into a table. Use the selection to format a row, column or individual cells. A cell can mix bold and italic words, colors and links.
- **Tables**: the handles on a selected table's rows and columns open **Row options** or **Column options** (add, move, delete, header row); drag a handle to move the row or column, and Shift- or ⌘-click handles to pick several.
- **Text and objects**: a selected picture or video has **Download image** or **Download video** in Properties. **Bring forward** and **Send backward** move one object a step; with three or more selected, **Distribute horizontally** and **Distribute vertically** space them evenly.
- **Narrow windows**: under about 1000px wide the slide rail hides and **Add slide** and **View** move to a card at the top-left of the stage (**View › Slide thumbnails** still shows the rail).
- **On a slow connection**, the browser can defer pictures in live thumbnails outside the visible area. Background snapshots can still load pictures from other slides. To avoid those requests, turn off **View › Slide thumbnails** in the single-slide view. When you reopen the deck in the same browser, the editor can show the current slide without loading pictures for the thumbnail rail. Turn thumbnails back on from the same menu.
- **Present** opens the show from the current slide. Click the down arrow beside **Present** to choose **Full screen**, **This window** or **New window**, and turn on **Speaker notes** if the deck has notes. With **New window**, the original window shows the speaker view. If the browser blocks the new window, the show plays in the current one. While you present, everyone following you turns with the show in their own editor; starting a show of your own stops following.
- **Videos**: a round play button marks a video on the stage and in the thumbnails; in the editor a clip shows its cover image until you play it. A clip you add plays its sound, plays once and, when presenting, waits for a click (change these in Properties). While presenting, a clip set to start with its slide does so; one that waits starts on a click or on the next step forward. Move over a playing clip for a bar at its bottom-left (restart, play or pause, sound), and click it to pause or play without turning the slide. A YouTube, Vimeo, Loom or Google Drive video shows its still and a play button, and its player loads, playing, once you click it.
- Drop an image to add it. Hold **Alt** or **Option** while dropping it on a picture to replace that picture. In Crop, finish to keep the changes or press **Esc** to cancel. Large clips can offer a smaller copy for the deck.
- **Request changes from your agent**: Pin a comment on a slide (e.g. *"simplify this comparison table into 3 bullets"*), then click **Send to agent**.
- **Live updates**: Slides your agent writes appear in place. If the connection drops, what changed meanwhile is merged once it is back.
- A copied link like `#slide-~route` follows its slide. Append `.only` for a presentation without the editing controls. To link to whichever slide occupies the third position, use `#slide-3`. A link copied while viewing history can point to a saved version.
- Click the zoom percentage to zoom in or out, fit the slide, zoom to the selection or see it at 100%. Pinching over the floating controls zooms the current slide or the Canvas view. The controls stay the same size, including the marking tools in comment mode. Pinching over the title bar has no effect.
- Open **Download** to save the current slide as PNG or the presentation as PDF, HTML or PowerPoint. **Print…** places one slide on each page. Use **Cancel export** to stop a running download.
- Choose **Current fonts** for editable PowerPoint slides with eligible fonts embedded where possible. **Basic fonts** substitutes common faces. **Slides as pictures** keeps each slide as one image. Check the conversion details for anything that changed. A standalone HTML deck plays local media offline. Videos that link to another site still need that site.
- After a break in the connection, the editor retries saving. If a slide has changed on disk, compare the available versions before choosing which edits to keep.

### Bring a deck over from claude.ai

A slide deck made on claude.ai is written in this type's own format (`project/deck.json` and `project/slides/<id>.html`), so Open Artifacts can make a local copy of it. On claude.ai, share the deck with anyone who has the link and copy the link from its Share menu (`https://claude.ai/artifact/<id>`). Paste it to your agent ("import this: https://claude.ai/artifact/…"), or run:

```bash
open-artifacts import https://claude.ai/artifact/<id>                      # into your Open Artifacts folder
open-artifacts import https://claude.ai/artifact/<id> --folder ./pitch     # into a folder of your choice
```

Without an agent, paste the link into **Import from link…** in the home page's **+** menu (`open-artifacts open`; in
Open Artifacts Desktop the tab bar's **+** menu, or **File > Import from Link…**) and choose **Make a copy**: the copy goes into your Open Artifacts folder and
opens. When it leaves an upload out, the dialog says which before the copy opens, and **Open** opens it. Another kind
of claude.ai artifact is refused in the dialog, which says how to bring a Claude doc, sheet, whiteboard or dashboard over instead.

- The copy is a new slides artifact of this computer, named from the deck's title; an agent opens it for you. Changing it changes nothing on claude.ai.
- The deck must be shared publicly, with anyone who has the link; otherwise the copy is refused (`not_found`). Ask its owner to share it that way.
- What comes over: every file of the deck's project (`deck.json`, every slide under `project/slides/`, installed design systems under `project/ds/`, and the shared `deck.css` of a deck that has one) and the uploads those files use (images, fonts, video), which become the copy's own uploads. An upload claude.ai no longer has is left out, and the answer names it.
- What does not: comments, the artifact's stored data (claude.ai shows that only to people who are signed in), and claude.ai's own editor files.
- Slide decks, [design canvases](design.md#bring-a-design-over-from-claudeai), [design systems](design-system.md#bring-a-design-system-over-from-claudeai) and [pages](page.md#bring-a-page-over-from-claudeai) copy this way. A Claude doc, sheet, whiteboard or dashboard is refused (`unsupported`): its content stays on claude.ai, and what its link shares is only Claude's editor. The answer says how to bring it over instead ([Docs](docs.md), [Sheets](sheets.md), [Whiteboard](whiteboard.md), [Data](data.md)). Another kind is refused too, and the answer says what it is.
- `https://claude.ai/code/artifact/<id>` and the deck's content address (`https://<uuid>.frame.claudeusercontent.com/…`) work too; anything after `#` (such as `#slide-…`) or `?` is ignored.
- Nothing of yours is sent: no sign-in, no cookie. Any failure writes nothing. When claude.ai asks for a check that only a browser passes, the copy cannot be made just then (`download_failed`): try again later.

## How to use (for agents)

- **Type ID**: `slides` (`type_url: "open-artifacts://type/slides"`)
- **Storage model**: Project files under `<root>/project/`:
  - `project/deck.json` — index (`v: 5`, `createdOnFiles`, `lists: "css"`, `format: {v: 1, shared: ["project/deck.css"]}`, `title`, `order`, `cover`, `sections`, `faces`, optional `size: "4:3"`, `designSystems`).
  - `project/deck.css` — shared CSS variables and reusable layout classes (no `@import`).
  - `project/slides/<id>.html` — one file per slide containing exactly one `<section id="<id>">...</section>` (optional `<aside>` last child for speaker notes; no `<html>`/`<head>`/`<body>`).
  - `project/ds/<folder>/` — copied design system `tokens.json`, fonts, and assets when a design system is installed.
- **Limits**: Up to 500 slides; up to 1 MB per slide; up to 4 custom font faces; uploaded media up to 25 MB each (a video clip added on the page of this computer, up to 32 MB).
- **From claude.ai**: a link to a slide deck shared publicly on claude.ai becomes a slides artifact with `Artifact {action: "import", source: "https://claude.ai/artifact/<id>"}`; the result's `notes` name any upload left out ([Bring a deck over from claude.ai](#bring-a-deck-over-from-claudeai)).

### Polygon shapes and picture frames

Set `clip-path: polygon(...)` on a `<div>`, `<img>` or `<x-shape>` in inline styles or shared `deck.css`. Percentage coordinates support triangles, hexagons, arrows and concave outlines. Mixed coordinates such as `calc(100% - 12px)` keep a fixed distance from an edge as the frame changes size. Put a photo's clip on its `<img>` for an editable crop and custom outline in PowerPoint. Clipped containers with children, and clips combined with a border, shadow, filter or rounded corners, export to PowerPoint as pictures. Only `polygon()` is supported: use `border-radius` for rounded or round frames. Inline `style` attributes take no `var()`, so write the px value there. [Polygon clipping reference](../../artifact-types/slides/reference/images.md#polygon-clipping)

### Workflow & commands

| Task | Under daemon (MCP tools) | Standalone CLI (`artifact-types/slides/scripts/cli.mjs`) |
| --- | --- | --- |
| Create | `Artifact {action: "publish", type_url: "open-artifacts://type/slides", title, open: "after_first_write"}` | `open-artifacts open <root> --type slides --title "<title>" --json` |
| Write slides | Write `<root>/project/deck.json`, `deck.css`, and `slides/*.html` with file tools (or `Artifact publish` with `if_match`) | Write directly under `<root>/project/` |
| Upload media/fonts | `Artifact {action: "call", url, name: "upload", args: {file: "<abs path>"}}` | `open-artifacts upload <root> <file>...` |
| Validate | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |
| Inspect selection | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root>` |

### Key rules for agents
1. Check for an existing `design-system` before picking fonts/colors; if installing one, copy its `tokens.json` and referenced assets/fonts into `project/ds/<folder>/` and declare tokens in `project/deck.css`.
2. Create the index (`project/deck.json`), shared styles (`project/deck.css`) and cover slide first. Continue in deck order, three per message. Write independent slides in parallel when supported.
3. Never use external `http(s)` image URLs or `data:` URIs—upload images/videos/fonts via `upload` and reference `/_blob/<id>` (or `project/ds/<folder>/...`).
4. Run `check` and address errors, warnings, layout issues and dropped styles. Use the host's slide emulator if available. Otherwise, share the link and preview the slides with complex layouts, manually placed labels or motion. If you lack a preview, identify what needs a visual check.
5. Preserve shape ids and connector attachments. When changing a picture, remove `data-alt-kept` along with the old description, decoration mark, crop and saved still. Supply only a description you know is accurate.

For full format rules and craft guidelines, read [artifact-types/slides/SKILL.md](../../artifact-types/slides/SKILL.md) and `artifact-types/slides/reference/`.
