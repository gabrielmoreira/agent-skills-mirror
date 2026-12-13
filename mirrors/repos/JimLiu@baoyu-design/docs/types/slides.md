# Slides

[中文](slides.zh-CN.md) · [All artifact types](../artifact-types.md)

**Slides** creates editable 16:9 (`1920×1080`) or 4:3 (`1440×1080`) presentation decks stored as plain local HTML/CSS/JSON files. Use it for pitch decks, talks, product reviews, training decks, or any presentation you want to arrange, edit in place, rehearse with speaker notes, present full screen, and export.

> **When NOT to use Slides:** Don't use it for long-form reading documents (use [Docs](docs.md)) or a one-off single-file HTML page.

## Key features

- **Direct slide editing**: Retype text, move/resize elements, tweak typography and colors, and reorder slides in the slide rail or section overview.
- **Move around**: On the Canvas view, scroll or swipe with two fingers to pan and **⌘ + scroll** (Ctrl + scroll) or pinch to zoom at the pointer; on one slide, **⌘ + scroll** or pinch zooms the slide. On the Canvas view, and on a slide zoomed in past the window, drag with the **right** or **middle** mouse button (or hold **Space** and drag on the slide) to pan; a right-button drag leaves the selection alone and opens no menu, while a right-click without moving still opens the menu. To zoom with the plain wheel instead, which suits a mouse, turn on **Scroll to zoom** in the **View** menu (on the Canvas view): the wheel on the Canvas view then zooms at the pointer without ⌘, and you pan by dragging. Content that scrolls by itself still scrolls. On a trackpad, two-finger scrolling zooms too while it is on. The choice is kept in this browser and shared by the design canvas, the whiteboard and the slides Canvas view.
- **Structured sections & outline**: Organize slides into named sections with descriptions visible in the overview grid.
- **Speaker notes, builds & transitions**: Add per-slide speaker notes (`<aside>`), step-by-step element builds, and slide transitions.
- **Presenter mode** supports full screen, this window, or a separate presentation window, with keyboard navigation and optional speaker notes.
- **Text styles**: the Theme panel lists every text style the deck uses (its font, weight and size, with how many texts use it). Change a style's font, weight, size, line height or letter spacing there and every text in that style changes with it.
- **Design System integration**: Install a [Design System](design-system.md) artifact so its brand colors, text styles, and font files appear in the editor pickers and slides stay on-brand.
- **Custom fonts & media**: Load Google Fonts or uploaded font files (`.woff2`, `.woff`, `.ttf`, `.otf`), plus uploaded images and video clips (`.mp4`/`.webm`).
- **Languages & right to left**: A slide names its language (`lang`), and a heading or paragraph in another language keeps its own, so it is read and exported correctly. Arabic, Hebrew, Persian and Urdu slides run right to left (`dir="rtl"`), on the stage and in PowerPoint.
- **Alt text**: Select one picture to describe it under **Alt text** in Properties, or tick **Decorative** so screen readers skip it (unticking brings the description back). A picture added on the page has no description until someone writes one, and `check` reminds the agent; replacing a picture clears the old description.
- **Polygon clipping** supports arbitrary polygons on panels and photos with px, percentage and mixed `calc()` coordinates. Simple panels and photos export as editable PowerPoint shapes and pictures.
- **Collaboration & history**: Pin comments directly onto slides, or in comment mode circle, underline or point an arrow at something with the mouse or a pen (the comment says what you marked), send threads back to your agent, and browse/restore version history. The **People here** card appears beside **Download** only while another person has the deck open. Click their avatar to open the follow menu.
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
- **Tables**: the handles on a selected table's rows and columns open **Row options** or **Column options** (add, move, delete, header row); drag a handle to move the row or column, and Shift- or ⌘-click handles to pick several.
- **Text and objects**: a selected picture or video has **Download image** or **Download video** in Properties. **Bring forward** and **Send backward** move one object a step; with three or more selected, **Distribute horizontally** and **Distribute vertically** space them evenly.
- **Narrow windows**: under about 1000px wide the slide rail hides and **Add slide** and **View** move to a card at the top-left of the stage (**View › Slide thumbnails** still shows the rail).
- **Present** opens the show from the current slide. Click the down arrow beside **Present** to choose **Full screen**, **This window** or **New window**, and turn on **Speaker notes** if the deck has notes. With **New window**, the original window shows the speaker view. If the browser blocks the new window, the show plays in the current one. While you present, everyone following you turns with the show in their own editor; starting a show of your own stops following.
- **Videos**: a round play button marks a video on the stage and in the thumbnails; in the editor a clip shows its cover image until you play it. A clip you add plays its sound, plays once and, when presenting, waits for a click (change these in Properties). While presenting, a clip set to start with its slide does so; one that waits starts on a click or on the next step forward. Move over a playing clip for a bar at its bottom-left (restart, play or pause, sound), and click it to pause or play without turning the slide. A YouTube, Vimeo, Loom or Google Drive video shows its still and a play button, and its player loads, playing, once you click it.
- **Request changes from your agent**: Pin a comment on a slide (e.g. *"simplify this comparison table into 3 bullets"*), then click **Send to agent**.
- **Live updates**: Slides your agent writes appear in place. If the connection drops, what changed meanwhile is merged once it is back.
- **Link to a specific slide**: Add `#slide-<number>` to the artifact URL (e.g. `#slide-3`).
- Click the zoom percentage to zoom in or out, fit the slide, zoom to the selection or see it at 100%.
- **Download** opens the format menu. Choose PDF, PowerPoint or HTML for the deck, or PNG for the current slide. **Print…** opens the browser's print dialog with one slide to a page. While a file is being made, **Exporting…** stays in the corner; close it (**Cancel export**) to stop.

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
2. Write `project/deck.json`, `project/deck.css`, and the cover slide first, then stream remaining slides (at most 3 slides per turn) so the user watches them arrive live.
3. Never use external `http(s)` image URLs or `data:` URIs—upload images/videos/fonts via `upload` and reference `/_blob/<id>` (or `project/ds/<folder>/...`).
4. Always run `check` after writing and fix all errors, warnings, layout findings, and dropped styles.

For full format rules and craft guidelines, read [artifact-types/slides/SKILL.md](../../artifact-types/slides/SKILL.md) and `artifact-types/slides/reference/`.
