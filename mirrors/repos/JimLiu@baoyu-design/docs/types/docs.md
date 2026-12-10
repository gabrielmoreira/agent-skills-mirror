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
  - **Export**: **Markdown**, **Word (`.docx`)**, **PDF** (Letter or A4), and **HTML** from **Share → Export** or CLI, plus portable `.zip` archives.

## How to use (for users)

### Create or import a doc
```text
/open-artifacts docs a 2027 hiring plan with tabs for Roles, Budget, and Timeline
/open-artifacts docs import ./spec.docx and propose edits for clarity as suggestions
/open-artifacts docs a technical RFC for migrating our auth service, including a Mermaid sequence diagram
```

Or start with no agent: on the home page, click the **Docs** tile under **Make something new** (rename it later from its card). A blank doc opens in its editor and you write in it yourself. A comment you **Send to agent** there waits until a session takes the doc (it calls `adopt`, or you pick one in the Ask pane), and that session then gets it once.

### Edit, review suggestions & export
- **Write & organize**: Edit directly in the rich-text editor, add tabs/subtabs in the sidebar, insert dates, dropdowns, or checklists.
- **Around the page**: The toolbar at the foot of the page holds **Font**, **Table**, **Image**, **Checklist**, **Dropdown** and **More** (the word count, lists, quote, code block, divider, table of contents, date, and **Make page wide**), then **Ask Agent** while an agent is listening: it opens the ask prompt at the caret. The card at the top left (☰) opens the tab list, with **Show on page** to list the tabs beside the text. The card at the top right switches between **Editing** and **Suggesting** (each with its own icon) and sets the zoom (**Fit**, 50% to 200%), with **Find and replace** (⌘/Ctrl+F) in the same menu. The doc's title opens its menu (⌄): **Show all comments**, **Version history**, **Rename**, **Lock document** for owners. Who else has the doc open shows in the Shell's bar, beside **History** and **Share**. The **Comments** button in the Shell's bar shows and hides the comments list; closing it (or Esc in the list) leaves the comments as they were before it opened, beside the text or hidden (Alt+Shift+C), and picking another tab closes it. The version list and the comments list open one at a time beside the page: opening one closes the other. The version list has two tabs. **History** titles each version by its time (the newest is marked **Current**) and folds a run of one author's versions on the same day into one row that opens from its caret. A row's **More actions** (⋯) restores that version or makes a copy of it. **Files** lists the pictures added to the doc's tabs, and picking one opens its tab. Esc in the text moves to the toolbar.
- **Table of contents**: Type `/` and pick **Table of contents**. It lists the tab's headings (down to level 3) as links and follows them as you rename, add or remove headings. Select it to reach its bar (or press F6), and press Esc to leave it.
- **Move a table**: Point at a table and a handle appears on its left. Drag it to move the whole table between other blocks (not into a table); click it to select all the table's cells.
- **Resize a table**: Point at a table and drag the ↔ handle at its bottom-right corner. Every column grows or shrinks in proportion, up to the room beside the text, and the table snaps to the text's width or that room as you near them. Undo takes it back in one step.
- **Add a last row or column**: Point at a table's last column and a **+** bar appears beside the table; point at its last row and one appears below it. Click it to add a column after the last one (or a row after the last one), with the caret in the new cell level with where you clicked.
- **Word count**: The **More** menu (⋯) at the foot of the page shows the words and characters of the open tab, and of the selection when there is one. Chinese and Japanese text is counted word by word.
- **Link to a selection**: Select some words and click **Copy link to selection** (⌘/Ctrl+Alt+L). Opening the link scrolls to those words and highlights them.
- **Link to a heading**: Point at a heading and a link button appears after its last word. Click it to copy a link to that heading.
- **Suggest edits yourself**: In **Suggesting**, what you type or delete becomes your suggestion instead of a change, and so does formatting (Bold, a link, a highlight or text colour: the words show the new look until someone accepts it). Enter inside a paragraph suggests a paragraph break, and Backspace at the start of a paragraph (or deleting across two) suggests taking the break out; Backspace right after a break you suggested takes it back. Only you can withdraw your own suggestions (⌘/Ctrl+Z withdraws the last one); anyone else accepts or rejects them.
- **Review suggestions**: Accept or reject proposed edits inline, or pin comments on words/suggestions and click **Send to agent**. In an existing thread, leave **Send to agent** checked to send your follow-up, or uncheck it to leave a comment for people. If the connection drops, Docs sends your comment or reply when it reconnects. A new comment keeps the selection you made when you sent it. If those words are deleted before it goes out, it isn't posted: the comment box tells you so and keeps what you wrote, and a comment sent after reconnecting shows as not posted, with its words to copy.
- **Comments**: `@` mentions a person or the agent (a comment that mentions the agent goes to it). Assign a thread from its menu, or check **Assign to** when your comment mentions one person. The comments list filters by **Open**, **Involving you**, **Resolved** and **All**, and marks replies you haven't read.
- **Import files**: Ask your agent to import an existing `.md`, `.docx`, or `.pdf` as a new tab.
- **Bring a Claude doc over**: A doc on claude.ai cannot be copied from its link (its text stays in Claude Docs). Export each tab from its Export menu as Word or Markdown, then import the files into one doc here: each becomes a tab.
- **Export**: Open **Share → Export** to download Markdown, Word (`.docx`), PDF, or HTML. In a doc with several tabs, Word and PDF ask whether to export the open tab or all tabs.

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
| Export | `Artifact {action: "call", url, name: "export", args: {format: "md" \| "docx" \| "pdf" \| "html", tab?, paper?, out?}}` | `open-artifacts export <root> --format docx\|pdf\|html [--tab t] [--paper a4\|letter] [--out file]` |
| Validate | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |

### Key rules for agents
1. **Skeleton first**: Create the doc with a title, headings, and `pending` blocks, show the page right away, and replace pending blocks one section per `update` so the user watches it fill live.
2. **Never write `<root>/doc/` directly** (and never use `Artifact publish` with `files` for Docs): always go through `create`, `read`, `update`, `batch`, `delete`, `import`, `export`. Under the daemon, run them with `Artifact call` rather than the script: the call goes through the open page's server. A script run that cannot reach the server writes the folder under the doc's write lock (`doc/.write.lock`), and the server reads it again within a second, so the open page shows it and later writes keep it.
3. **Pass `ifRev`** on updates to avoid overwriting concurrent user edits, and use `"suggest": true` when revising a user's existing prose unless they asked for direct edits.
4. Put chips (`<?oa block KEY?>`) cleanly in markdown with definitions in `blocks` (`pending`, `date`, `mention`, `dropdown`, `paragraph`).

For complete ops syntax, chip rules, tabs, and suggestion workflows, read [artifact-types/docs/SKILL.md](../../artifact-types/docs/SKILL.md) and `artifact-types/docs/reference/`.
