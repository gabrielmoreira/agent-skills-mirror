# Docs

[中文](docs.zh-CN.md) · [All artifact types](../artifact-types.md)

**Docs** creates living, multi-tab rich-text documents backed by a block- and character-ID store (`doc/doc.json`). Use it for proposals, specs, project plans, reports, memos, handbooks, guides, meeting notes, and any document you want to write, review with tracked suggestions, comment on, share, and export.

> **When NOT to use Docs:** Don't use it for one-off answers read once in chat, for editing an existing `.docx` in place as Word, or for slide presentations (use [Slides](slides.md)).

## Key features

- **Tabs & nested subtabs**: Organize complex proposals, specs, or handbooks into multiple tabs and subtabs inside one artifact, with live cross-tab link chips.
- **Rich blocks & Mermaid diagrams**: Headings, paragraphs, bullet/numbered/check lists, tables, code blocks, quotes, horizontal rules, uploaded images, and fenced `mermaid` diagrams rendered live.
- **Inline smart chips**: Insert structured dates (`YYYY-MM-DD`), `@`-mentions, live tab links (which auto-update if a tab is renamed), and custom dropdown status lists (`enums`).
- **Tracked suggestions (Suggesting mode)**: Agents or collaborators can propose edits as suggestions that you accept or reject one by one—and comment directly on suggestions.
- **Live progressive drafting (`pending` blocks)**: Agents lay out a document skeleton with `pending` section placeholders, open the page immediately, and fill sections one by one while you watch.
- **Comments, reactions, find & replace, per-tab history**: Anchor comments to specific words or suggestions, react inline, search/replace across the tab, and inspect or restore per-tab version history.
- **Imports & exports**:
  - **Import**: Markdown (`.md`), plain text, **Word (`.docx`)**, and **PDF** (as a new doc or a new tab in an existing doc).
  - **Export**: **Markdown**, **plain text**, **Word (`.docx`)**, **PDF** (Letter or A4), and **HTML** from **Share → Export** or CLI, plus portable `.zip` archives.

## How to use (for users)

### Create or import a doc
```text
/open-artifacts docs a 2027 hiring plan with tabs for Roles, Budget, and Timeline
/open-artifacts docs import ./spec.docx and propose edits for clarity as suggestions
/open-artifacts docs a technical RFC for migrating our auth service, including a Mermaid sequence diagram
```

Or start with no agent: on the home page, click the **Docs** tile under **Make something new** (rename it later from its card). A blank doc opens in its editor and you write in it yourself. A comment you **Send to agent** there waits until a session takes the doc (it calls `adopt`, or you pick one in the Ask pane), and that session then gets it once.

### Edit, review suggestions & export

- **Folding and review**. Press ⌘/Ctrl+Alt+Enter in a heading to fold or expand its section. Tab or Esc on the arrow returns to the heading. You can suggest turning a bullet into a toggle. Suggestion buttons describe the change to screen readers. Use the arrow keys to move between actions and **More → Copy link** to share a card. Undo skips text another writer has replaced.
- **Pictures in long documents**. When the document includes a picture’s dimensions, the editor reserves its space so the browser can load it as you scroll closer. You can print or export without scrolling through the document first.
- **Charts and diagrams**. Ask the agent to chart rows or an uploaded CSV, or draw a diagram with editable SVG labels. Select a mark to inspect its source or leave a comment. Select a label and choose **Edit text** to rename it. **Set size** offers Small to Extra large, and **Full page width** (also in the widget's **More actions** menu, with Refresh and Delete widget) lays a chart across the whole page, past the text on both sides as far as the window allows. On a screen narrower than the text, such as a phone, a chart keeps its width and scrolls sideways in its own frame. Review a proposed drawing before confirming acceptance. History keeps published pictures. Word, PDF and HTML show the picture. Plain text and Markdown keep its title and caption.
- **Format selected text**. On the floating toolbar, use **Text color** (boxed A) to change the letters and **Fill color** to highlight them. A slash means no fill. In a table, **Fill color** also offers cell backgrounds. In a narrow window, choose **More formatting** (⋯) to see the remaining tools. On touchscreens, swipe along the toolbar.
- **Writing with a model**. When the host provides a model, the local owner can select text in **Editing** and choose **More → Review** on the bottom toolbar. Under **Selection**, choose a tool such as **Make clearer**. On a phone, tap **Ask Agent about the selection** on the floating toolbar. The first request asks for permission. Check the response before applying it. **Facts to check** uses evidence in the current tab. Verify external claims separately. **Catch me up** and **Whose turn** use the local history and discussions.

- **Tabs and headings**. Open the top-left menu to turn **Show on page** on or off. When the list is pinned, select a tab in the sidebar or click **New tab…** below it. Otherwise, open the menu with the current tab’s name to switch or create tabs. On desktop, creating a second tab or duplicating the only tab turns on **Show on page** unless you’ve already chosen a location. Each tab’s **⋯** menu lets you add a subtab, import a file or open **Deleted tabs**.
- **Navigate the outline**. The outline includes the first block if it’s a heading, followed by level 1–3 headings. It appears on desktop with at least two tabs or two headings. When **Show on page** is on and there’s room, drag the sidebar’s edge to resize it and click the current tab to toggle its headings. Otherwise, hover over or click the short lines on the left to see the current tab’s headings expanded. The outline marks your place as you scroll.
- **Write and organize**. Type directly in the editor and insert dates, dropdowns or checklists.
To rename the whole document, choose **Rename** from its title menu and type in place. The library card
shows the same name. While the document is locked, the owner must unlock it before anyone can rename it,
including from the library. Expand **Locked by …** above the document to see the lock note and, as an owner, choose **Unlock document**. The notice scrolls with the page.

- **Bottom toolbar**. Use **Table**, **Media**, **List** or **Insert** to add content. Open **More** (⋯) for the word count, **Font styles**, **Make page wide**, **Review** and **Print**. When an agent is listening, **Ask Agent** opens a prompt at the caret. Press Esc in the text to reach the toolbar.
- **Text size and spacing**. On a screen narrower than 600 px, such as a phone, the text is 17 px with 20 px margins and the tabs are in the menu at the top; wider, it is 16 px. A tab written mostly in Chinese, Japanese or Korean gets more space between lines (1.75 instead of 1.5).
- **Mode and zoom**. At the top right, switch between **Editing** and **Suggesting** or open **Zoom** for **Fit**, 50% to 200% zoom and **Find and replace** (⌘/Ctrl+F). In read-only desktop views without a bottom toolbar, **Zoom** also offers **Review** and **Print** when available.
- **Pinch to zoom.** By default, a trackpad pinch scales only the document (50% to 200%). This also works over the tabs button, zoom button, bottom toolbar and marking tools in comment mode. Pinching over the title bar has no effect. To zoom the whole page, turn on **Zoom shortcuts enlarge everything** in the **Zoom** menu.
- **Editing together**. Everyone who can edit (you, people on your network or a live share with edit access, and the agent) can type in the same tab, even the same paragraph, at once. Each change appears on the others' pages as it is saved, without reloading, and both people's words stay; people with view-only access only read. If someone deletes the text you were typing into before your words were saved, your words can't go back where they were: they are kept at the top of the page, whole, with **Copy** and **Delete text** (which asks first), and a note says so. They are kept on that page only, so copy them back in before you reload.
- **Document menu**. Click the title to use **Show all comments**, **Version history** or **Rename**. Owners can also choose **Lock document**. Who else has the doc open shows in the Shell's bar, beside **History** and **Share**. While the agent works on a comment it took and has not written since, its caret waits, pulsing and with its name, at the end of that comment's text; once it writes, the caret follows what it wrote. The comments button in the Shell's bar (or C where nothing types) turns comment mode on and off; its menu's **Show all comments** shows the comments list, and closing it (or Esc in the list) leaves the comments as they were before it opened, beside the text or hidden (Alt+Shift+C), and picking another tab closes it. The version list and the comments list open one at a time beside the page: opening one closes the other. The version list has two tabs. **History** titles each version by its time (the newest is marked **Current**) and folds a run of one author's versions on the same day into one row that opens from its caret. A row's **More actions** (⋯) restores that version or makes a copy of it. **Files** lists the pictures added to the doc's tabs, and picking one opens its tab.
- **Table of contents**: Type `/` and pick **Table of contents**. It lists the tab's headings (down to level 3) as links and follows them as you rename, add or remove headings. Select it to reach its bar (or press F6), and press Esc to leave it.
- **Move rows and columns**. Point at any cell to see a handle above its column and another to the left of its row. Hover over either handle to highlight the column or row. Click for options, or drag to reorder.
- **Add a row or column**. Point at any cell and click the round **+** below the bottom left to add a row, or the **+** beside the top right to add a column. If the right edge is out of view, scroll the table sideways to reach it.
- **Resize a table**. A wide table can extend into the margins. Drag a divider to resize one column. With **Full page width** on, the adjacent column gives or takes the same amount of space. For a table with at least two columns and default or left alignment, drag the vertical handle halfway down the right edge to scale all columns together. It snaps to the text width or the available page width. Undo restores the previous widths in one step.
- **Read a wide table**. A table too wide for the window scrolls sideways by itself, and the text around it stays put. It does so in a doc you can only view, in **Viewing** and in a past version too, on a phone as on a computer.
- **Move the whole table**. Point just to the left of the table and drag the dots to move it between blocks. Click the dots for table options, including **Full page width** and border styles.
- **Cell colours**: A cell's menu offers nine fills: gray, red, orange, yellow, green, teal, blue, purple and pink. A cell keeps any other colour the agent gives it, and text in a cell with a dark fill is drawn light so it stays readable.
- **Word count**: The **More** menu (⋯) at the foot of the page shows the words and characters of the open tab, and of the selection when there is one. Chinese and Japanese text is counted word by word.
- **Link to a selection**. Select some words and choose **Link options → Copy link to selection** or press ⌘/Ctrl+Alt+L. When formatting is unavailable, **Copy link to selection** appears directly on the toolbar. Opening the link scrolls to those words and highlights them.
- **Link to a heading**: Point at a heading and a link button appears after its last word. Click it to copy a link to that heading.
- **Suggest edits yourself**: In **Suggesting**, what you type or delete becomes your suggestion instead of a change, and so does formatting (Bold, a link, a highlight or text colour: the words show the new look until someone accepts it). Enter inside a paragraph suggests a paragraph break, and Backspace at the start of a paragraph (or deleting across two) suggests taking the break out; Backspace right after a break you suggested takes it back. Only you can withdraw your own suggestions (⌘/Ctrl+Z withdraws the last one); anyone else accepts or rejects them.
- **Review suggestions**: Accept or reject proposed edits inline, or pin comments on words/suggestions and click **Send to agent**. In an existing thread, leave **Send to agent** checked to send your follow-up, or uncheck it to leave a comment for people. If the connection drops, Docs sends your comment or reply when it reconnects. A new comment keeps the selection you made when you sent it. If those words are deleted before it goes out, it isn't posted: the comment box tells you so and keeps what you wrote, and a comment sent after reconnecting shows as not posted, with its words to copy.
- **Comment marks**: In comment mode the shared annotation tools replace the toolbar at the foot of the page: with **Comment** you select and comment as always (typing and suggesting still work), and with the pen, shapes (line, arrow, rectangle, ellipse, numbered steps) and text you draw on the page, then **Write comment**, or **Add marks** at the top right of a comment's box. Marks drawn round words hang on those words, else on the block they ring; they are the comment's, not the doc's. An open or hovered thread draws its marks where its words are now, following edits above and the page's scroll and zoom; when its words are gone or rewrapped into another shape, its card says the place may have changed. The card always shows that picture as an attachment under the comment (a reply with marks shows its own); click it to see it full size. Threads are numbered (`#n`) in their cards and the list, which shows a thumbnail of the marks. Closing comment mode with marks or words not posted asks first, naming what would be lost (**Keep editing** or **Discard**); **Discard** drops the marks and the words written with them, so the next comment starts empty, and a comment set aside on its pencil pin keeps its words; if the picture cannot be taken, **Try again** or **Post without picture**. From the keyboard, F6 goes from the page to the annotation toolbar; the arrow keys move along it to **Write comment**, Return puts the keyboard in the comment's field, Escape there closes the comment and comes back to the toolbar, and F6 on the toolbar goes back to where you were. The agent gets the number, where the comment is (the block's id and words), the marks in words and the picture.
- **Comments**: `@` mentions a person or the agent (a comment that mentions the agent goes to it). Assign a thread from its menu, or check **Assign to** when your comment mentions one person. The comments list filters by **Open**, **Involving you**, **Resolved** and **All**, and marks replies you haven't read.
- **Import files**. Drag a Markdown, text, Word or PDF file onto the document, choose **⋯ → Import file…** beside any tab, or ask your agent to import it as a new tab.
- **Bring a Claude doc over**: A doc on claude.ai cannot be copied from its link (its text stays in Claude Docs). Export each tab from its Export menu as Word or Markdown, then import the files into one doc here: each becomes a tab.
- **Export**: Open **Share → Export** to download Markdown, plain text, Word (`.docx`), PDF, or HTML. In a doc with several tabs, Word and PDF ask whether to export the open tab or all tabs.

## How to use (for agents)

- **Type ID**: `docs` (`type_url: "open-artifacts://type/docs"`)
- **Storage model**: Structured tabbed block/character-ID store under `<root>/doc/` (`doc/doc.json`). **Never edit files under `<root>/doc/` by hand**—always call the type's actions.

### Workflow & commands

| Task | Under daemon (MCP tools) | Standalone CLI (`artifact-types/docs/scripts/cli.mjs`) |
| --- | --- | --- |
| Create | `Artifact {action: "publish", type_url: "open-artifacts://type/docs", title, open: "after_first_write"}` then `call` `create` | `open-artifacts create <root> <birth-json>` (or `--markdown <file>`) |
| Import file | `Artifact {action: "call", url, name: "import", args: {file: "<abs path>", name?}}` | `open-artifacts import <root> <file> [--name n]` |
| Read outline / view / search / history / suggestions | `Artifact {action: "call", url, name: "read", args: {call: {ref, payload: {kind: "outline" \| "view" \| "search" \| "markdown" \| "history" \| "suggestions"}}}}` | `open-artifacts read <root> [<tab> [--view \| --search ... \| --markdown \| --suggestions \| --history]]` |
| Edit / propose suggestions | `Artifact {action: "call", url, name: "update", args: {call: {ref, payload: {ops: [...], ifRev?, suggest?: true}}}}` | `open-artifacts update <root> '{"tab":"<tab>","ops":[...],"suggest":true}'` |
| Batch tabs / enums | `Artifact {action: "call", url, name: "batch", args: {call: ...}}` | `open-artifacts batch <root> <call>` |
| Upload picture | `Artifact {action: "call", url, name: "upload", args: {file: "<abs path>"}}` | `open-artifacts upload <root> <file>...` |
| Export | `Artifact {action: "call", url, name: "export", args: {format: "md" \| "text" \| "docx" \| "pdf" \| "html", tab?, paper?, out?}}` | `open-artifacts export <root> --format docx\|pdf\|html\|text [--tab t] [--paper a4\|letter] [--out file]` |
| Validate | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |

### Key rules for agents
1. **Skeleton first**: Create the doc with a title, headings, and `pending` blocks, show the page right away, and replace pending blocks one section per `update` so the user watches it fill live.
2. **Never write `<root>/doc/` directly** (and never use `Artifact publish` with `files` for Docs): always go through `create`, `read`, `update`, `batch`, `delete`, `import`, `export`. Under the daemon, run them with `Artifact call` rather than the script: the call goes through the open page's server. A script run that cannot reach the server writes the folder under the doc's write lock (`doc/.write.lock`), and the server reads it again within a second, so the open page shows it and later writes keep it.
3. **Pass `ifRev`** on updates to avoid overwriting concurrent user edits, and use `"suggest": true` when revising a user's existing prose unless they asked for direct edits.
4. Put chips (`<?oa block KEY?>`) cleanly in markdown with definitions in `blocks` (`pending`, `date`, `mention`, `dropdown`, `paragraph`).

For complete ops syntax, chip rules, tabs, and suggestion workflows, read [artifact-types/docs/SKILL.md](../../artifact-types/docs/SKILL.md) and `artifact-types/docs/reference/`.
