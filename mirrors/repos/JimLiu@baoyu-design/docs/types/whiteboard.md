# Whiteboard

[中文](whiteboard.zh-CN.md) · [All artifact types](../artifact-types.md)

**Whiteboard** is a shared, infinite canvas stored as small live-synced JSON documents where you and your agent think visually together. Use it for brainstorms, sprint retros, flowcharts, system architecture diagrams, mind maps, user journey maps, and collaborative workshops.

> **When NOT to use Whiteboard:** Don't use it for pixel-exact UI screens or print pieces (use [Design](design.md)), slide decks (use [Slides](slides.md)), or long-form specs (use [Docs](docs.md)).

## Key features

- **Rich visual primitives**: Sticky notes, shapes, labeled sections, free text, smart routing arrows/connectors (powered by Rust/WASM geometry), hand-drawn pen ink, uploaded images/SVGs, **screen sketches** (wireframes the agent writes as HTML and the board draws by hand, with real, searchable words), tables, stickers (great for dot-voting), timers, link cards, and **live working HTML embeds** (mini prototypes, calculators, interactive charts).
- **Real-time multiplayer collaboration**: Live cursors, presence avatars, shared editing, and built-in workshop timers when shared on a LAN or hosted site.
- **Spatial AI teammate**: The agent understands what you have selected or anchored a comment to, rearranges/tidies layouts cleanly, extends existing sections without duplicating them, and shifts neighboring items to prevent overlap.
- **Comments & "Send to agent"**: Pin comment threads to specific elements or areas and send them straight to your agent. To see the board without pins, choose **Hide comment pins** from the menu beside the comments button. The board remembers this choice in your browser. Pins always show in comment mode, and the open comment stays visible. **Show comment pins** brings them back. PNG exports never include pins.
- **Exports & archives**: Export the board as **PNG** from **Share → Export** (or as an **animated GIF** or **MP4 video** when it has flowing arrows), or archive the entire board (documents, uploads, comments, history) as a portable `.zip`.

## How to use (for users)

### Create a whiteboard
```text
/open-artifacts whiteboard a sprint retro board with What Went Well, Friction, and Action Items
/open-artifacts whiteboard an architecture diagram of our event-driven payment pipeline
/open-artifacts whiteboard a mind map of Q4 growth experiments
```

Or start with no agent: on the home page, click the **Whiteboard** tile under **Make something new** (rename it later from its card). A blank board opens in its editor and you add notes yourself (right-click the board, **Add a note here**). A board made empty some other way opens on its empty state; its **Start blank** opens the same editor. What you **Send to agent** waits until a session takes the board.

### Edit a board

- Select a sticky note, shape or text box, or edit its text. Open **List** on the floating toolbar and choose **Bulleted list** or **Numbered list**. Choose **None** to remove the bullets or numbers.
- Open **Find and replace** with **Ctrl+H** or **Command+Shift+H**. Limit a correction to one page or review matches across the board. One Undo reverses the whole replacement.
- Align a column independently in a table. Drop votes on cells and drag a row to see the votes move with it. Label colour keys explicitly, for example “Green = Done”, to make them useful to screen readers.
- Select several items on a desktop and use **Turn into** to prepare a request for a different artifact. Review it before sending. For supported local links, use **Show in page** to view an artifact in place. Editing requires **Allow edits** and access to that artifact.
- Pick a layer to move, hide or paint it. Short SVG labels follow the drawing style. A named `data-person` layer can carry a pose, clothing and props. Rust and WebAssembly handle pose geometry and letter contours. The saved picture keeps its editable SVG groups, including an optional foreground layer for hands.
- Set `lang` in the board URL, for example `?lang=zh-CN`. The editor loads controls in that language when available and leaves your content unchanged.

### Collaborate & export
- **Draw & rearrange**: Drag stickies, group ideas into sections, draw arrows or ink sketches, drop stickers to vote, and start a countdown timer.
- **Pen pressure and tilt** work differently for each tip. Press harder to deepen the grain of a Crayon stroke or spread the wet tip of the Brush. The Marker keeps its broad face on the page as you write. Tilt the pen to change the angle of its chisel edge. The board saves these pen movements, so the stroke keeps its character after you move it, reopen the board or export an image. Older strokes still draw from their points.
- To **draw on a picture**, select a styled drawing and choose **Draw**. To work on just one layer, double-click it first. Choose **Pen**, **Crayon** or **Marker** (**Brush** on watercolors). Pick a size and a color, then drag. On watercolors, use **Pen** for fine lines and the largest **Brush** for broad washes. Use **Eraser** to rub out part of the picture. Click outside the picture to finish.
- To **change a fill**, click a filled shape with **Marker** or **Brush**. You can also Tab to **Shapes to color**, move between shapes with the arrow keys and press Enter or Space to apply the color. Blueprints have no fill picker. With **Single-key shortcuts** enabled in the shortcuts sheet (⌘/ or Ctrl+/), press **P** to draw on the selection, **W** to erase and `[` or `]` to change size.
- Open **Layers** to **Hide edits** or **Show edits**. **Eraser → Clear edits** removes edits on the selected layer or, if you opened the whole drawing, across the picture. Copy a drawing to paste an editable copy on the board. Where the browser supports it, you can also paste a PNG with the visible marks, fills and erasures into another app.
- **Move around the board**: Scroll or swipe with two fingers to pan, and **⌘ + scroll** (Ctrl + scroll) or pinch to zoom at the pointer. Drag with the **right** or **middle** mouse button, hold **Space** and drag, or use the **Hand** tool to pan; a right-button drag leaves the selection alone and opens no menu, while a right-click without moving still opens the menu. To zoom with the plain wheel instead, which suits a mouse, turn on **Scroll to zoom** in the zoom menu: the wheel then zooms at the pointer without ⌘, and you pan by dragging. Content that scrolls by itself still scrolls. On a trackpad, two-finger scrolling zooms too while it is on. The choice is kept in this browser and shared by the design canvas, the whiteboard and the slides Canvas view.
- **Jump to a section**: Open the zoom menu at the top right and pick a section under **Go to section**; the view glides to it, title included, at up to 100%. Sections without a title are not listed.
- **Pages**: A board can be split into pages, seen one at a time. The button at the top left shows the open page and how many there are; click it for the list. Click a row to switch, **New page** to add one (its name is selected, so you can type the new name straight away), and a row's **…** menu to rename it, move it up or down, or delete it. A page with things on it asks before it goes, and one with locked items can't be deleted until they are unlocked. Each page keeps its own view. Refreshing the tab restores the open page, position and zoom. Links to a page, item or group take priority. If someone deletes your open page or you undo adding it, the first remaining page opens at its own last view or fits its content. Undo follows the change: when it is on another page, the first undo takes you there and says so, and the next one undoes it. A request you send to the agent carries the page you sent it from. On a wide window, once a page has subpages the list stays open at the left; drag rows to reorder them or onto another page to make subpages, and use a row's **+** to add one. Type `@` in text to link to a page (pick **Link**, **Mention** or **Card** with the arrow keys); a page link's **Show as** switches between those looks. Clicking a link or card opens its page, and **Back** returns. Right-click selected items and choose **Move** to send them to another page or a new one. The page list's row menu also has **Copy link to page** and **Add card to current page**, and you can drag a row onto the board for a card.
- **Pictures on large boards**. When you open a link to one item, the browser can wait to load distant pictures until you pan or zoom toward them. A view that fits the whole board can still load all its pictures.
- **Link to things on the board**: Right-click an element and pick **Copy link to item**, then paste it onto the board as a link card, onto a picture, or into a text link; in a text link field you can also pick a section from the list. Clicking such a link takes the view to the element and rings it briefly; **Back** at the bottom returns to where you were. A card whose element was removed turns grey. A copied link opened in a browser opens the board at that element.
- **Flowing arrows**: Select an arrow, open **Line** and pick **Flowing**: its dashes keep travelling towards the head, to show where something moves (requests, data, money). **Dashed** stills it again. To keep lines still on your own screen, turn off **Animate lines** in the zoom menu; they also stay still when your system asks for reduced motion.
- **Comment and annotate**: Turn on comment mode with the board's **Comment** button (in the Open Artifacts shell, **Comment or mark**; its menu also opens the pen straight away). Click an item or a point to comment on it, or drag across an area. The board's tools make way for the annotation tools: **Pen**, rectangle, ellipse, arrow, line and numbered **Step** marks, and **Text**, with a color and a line width (shown as soon as a tool is in hand), **Undo**, **Redo** and **Clear all** (single keys **P**, **R**, **O**, **A**, **T** and **V** for the pointer, ⌘Z and ⇧⌘Z, or Ctrl, and Ctrl+Y). A pen click leaves a dot, and Enter with a shape tool adds that shape in the middle of the view. Click a mark to move or resize it. Choose **Write comment** to say what you mean beside the marks; a comment on an item can get marks with **Add marks**, at the top right of its box. Marks belong to the comment, not the board: nobody else sees them before you post, they never become board items and they stay out of exports. Posted, they are kept in board units with a picture of what you had in view (the marks with what is round them), numbered with the thread (**#7** on its pin, its card and in **All comments**, with a thumbnail). Opening a thread draws its marks again, following the item if someone has moved it since; when the item is gone, a faded pin opens the thread. Dragging a comment's pin to another spot moves the comment and leaves its marks where they were drawn. The card always shows that picture as an attachment under the comment (a reply with marks shows its own); click it to see it full size. Leaving comment mode with marks or words you haven't posted asks first, naming what would be lost (**Keep editing** or **Discard**). **Discard** drops the marks and the words written with them, so the next comment starts empty; a comment set aside on its pencil pin keeps its words. From the keyboard, F6 goes from the canvas to the annotation toolbar (Tab gets there too); the arrow keys move along it to **Write comment**, Return puts the keyboard in the comment's field, Escape there closes the comment and comes back to the toolbar, and F6 on the toolbar goes back to where you were. Afterwards you get the board tool you had back.
- To **ask your agent in context**, select items and choose **Ask**, or pin a comment and choose **Send to agent**. A request can wait as **Queued**. When the session takes it, the row says **Sent to the agent**. Check the chat if you see **The agent needs you in the chat.** or **The agent answered. Check the chat.** If a send is uncertain, look for **May not have sent.** and check for the request before sending it again.
- **Bring a Claude whiteboard over**: A whiteboard on claude.ai cannot be copied from its link: what is on it stays in claude.ai's live store, and its link shares only Claude's editor. Download it as a PNG from its Export menu and drop the picture on a whiteboard here, or ask an agent to redraw it here as a whiteboard.
- **Export**: Open **Share → Export** to download a PNG image, or, on a board with flowing arrows, an **Animated GIF** of them that loops (half a second, ten frames, framed like the PNG) or an **MP4 video** (six silent seconds, longest edge 1920 pixels). A browser that cannot make videos shows the MP4 row greyed out, with the reason. While the file is being made the board says **Exporting…**; in a browser on the computer that runs Open Artifacts the file goes to that computer's Downloads folder, not the browser's downloads, so the board then says **Exported** with the file's full path ([Where an export is saved](../artifact-types.md#where-an-export-is-saved)).

## How to use (for agents)

- **Type ID**: `whiteboard` (`type_url: "open-artifacts://type/whiteboard"`)
- **Storage model**: Live JSON document store under `<root>/db/`:
  - `db/board/meta.json` — board title and element stacking order.
  - `db/board/pages.json` — the page list, on a board split into pages: `{"pages": {<id>: {"name", "at", "parent"}}}`. An element's `page` names the page it is on; without one it is on the first page, `p1`.
  - `db/elements/<id>.json` — one JSON document per board element (sticky, shape, section, text, arrow, ink, image, table, sticker, timer, link card, embed).
  - `db/paint/<id>~<key>.json` — brushwork referenced by an element's `paint`. Preserve those references and the positions and IDs of layers in the drawing's `edits` summary.

### Workflow & commands

| Task | Under daemon (MCP tools) | Standalone CLI (`artifact-types/whiteboard/scripts/cli.mjs`) |
| --- | --- | --- |
| Create | `Artifact {action: "publish", type_url: "open-artifacts://type/whiteboard", title, open: "after_first_write"}` | `open-artifacts open <root> --type whiteboard --title "<title>" --json` |
| Read board | `ArtifactData {action: "list", url, collection: "elements"}` / `get` `board/meta` | `open-artifacts read-db <root> [elements \| board/meta]` |
| Write / batch | `ArtifactData {action: "batch", url, writes: [...]}` (`set`/`update`/`delete`; a `set` over an existing document, and a `delete`, take `if_match`) | `open-artifacts write-db <root> '<writes>'` (supports `{"$file":"..."}`) |
| Upload images | `Artifact {action: "call", url, name: "upload", args: {file: "<abs path>"}}` (returns the `/_blob/<id>` url for an image's `src`) | `open-artifacts upload <root> <file>...` |
| Validate | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |
| Inspect view/selection | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root>` |

### Key rules for agents
1. Match the spatial form to the idea (loop for cycles, lanes for handoffs, tree for breakdowns, matrix for comparisons)—avoid generic grids of identical boxes.
2. Target roughly `1500×750` for a new board so text opens at a readable zoom level, keeping clear spacing (24 px between neighbors, 64 px for arrows, 144 px for labeled arrows).
3. Respect human edits on existing boards: read fresh before writing, extend in place rather than building duplicate copies beside existing clusters, and shift neighbors/stickers together when resizing.
4. Use `ArtifactData` `batch` (up to 500 writes per batch) so updates apply atomically; use `{"__delete__": true}` inside `update` to remove fields.
5. Make an arrow flow with `"dash": true, "flow": true` only when something moving along it is the point; it counts as one of the board's marks, so say what it means in a key or label (`check` warns about a `flow` without `dash`).
6. Link to elements of the same board with `#element=<id>` (a link card, a picture's `href`, or `[label](#element=<id>)` in text) for an index or a path through a large board; fix or remove the links when deleting their target (`check` warns).
7. On a board with pages, work on the page the request came from (`page` in the view context) and read `reference/pages.md` first; add a page only when asked.

For full element schemas, drawing craft, and ideation guidance, read [artifact-types/whiteboard/SKILL.md](../../artifact-types/whiteboard/SKILL.md) and `artifact-types/whiteboard/reference/`.
