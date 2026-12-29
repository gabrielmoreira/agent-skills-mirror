# Data

[中文](data.zh-CN.md) · [All artifact types](../artifact-types.md)

**Data** builds live dashboards, KPI trackers, scorecards, interactive visualizations, and narrative data reports backed by small JSON documents (`db/`) and rendered with plain HTML, CSS, JavaScript, and `d3`. Every time a reader opens the page, numbers recompute transparently from their sources.

> **When NOT to use Data:** Don't use it when the user wants an editable cell/formula spreadsheet (use [Sheets](sheets.md)) or a slide presentation (use [Slides](slides.md)).

## Key features

- **Three transparent dataset kinds**:
  1. **Live MCP connector queries** (`kind: "call"`): Query databases, analytics, or SaaS tools configured in `~/.agents/open-artifacts/connectors.json`—keeping metrics fresh automatically with configurable staleness/refresh policies.
     The daemon runs these connectors once for the whole computer; a `page` artifact that declares `mcp` reaches the same ones, after the person allows it.
  2. **Attached files** (`kind: "file"`): Upload CSV, TSV, JSON, or text files; a CSV's separator (comma, semicolon or tab) is the one its first line uses most (Excel workbooks imported via the page are converted cleanly to CSV sheets by the agent).
  3. **Live calculations & loaders** (`dash.calc`, `dash.loader`): Transform, join, and compute derived metrics in the browser.
- **Built-in Sources panel**: Shows every reader where every number came from, its query/script, and how fresh it is.
- **Interactive filters & safe rules**: Bind page filters (`{{name}}`) directly into dataset parameters, validated by Rust/WASM filter rules (`open-artifacts-data-rules`).
- **Hand editing, looks & Design Systems**: Users can edit words directly on the page, switch ready-made visual looks, or install a [Design System](design-system.md). Base dashboard tokens include optical CJK–Latin font stacks, automatic CJK–Latin spacing (`text-autospace`), tabular table numerals, and tuned measure/leading defaults for `[data-read]` narrative columns, all at low specificity so an installed design system (`dash/look`) or page CSS takes precedence.
- **Pages from claude.ai dashboards**: A dashboard page brought over from claude.ai keeps its styles as written. Its `--cds-*` and `--font-anthropic-*` names stand for the dashboard's own tokens, so it follows light and dark and any look; `check` reports a claude.ai name that has no counterpart here.
- **One shared draft**: Everyone who can edit the dashboard works in one autosaved draft that others see only once it is published. An agent's turn is published when it ends unless **Auto-publish** is off (in the ⋯ menu of **Version history**, or the draft’s own menu), someone else's changes are in the draft too, or the dashboard changed since the draft began; then it waits for **Publish**. A discarded draft can be restored from version history, and viewers can open the draft with **See draft**.
- **Version history** opens a panel with every kept version, newest first. Choose one to see it on the page with today’s data and, while **Show changes** is on, what it changed; choose it again, press Esc or pick **Back to editing** to return. Owners and editors can use a version’s ⋯ menu for **Restore this version** (the message that follows has **Undo**), **Rename** and **Add a note**; clear a name or a note to remove it. When the 500-version limit is reached, versions without a name or a note are removed first and named ones last.
- **Shared connector access**: In Sources, a connector's *Load data using* can be switched from *Their access* (shown as *Each viewer*, only the owner's page runs its live queries) to *Your access*: the owner's computer approves the exact calls the dashboard's datasets make and runs them for everyone who opens it, a filter's values within its rules, each answer reused for at least five minutes. The approval stays on the owner's computer, never in the artifact or a published copy. `read.sheet` reads the cells a Sheets connector returns.
- **Remix & Read-aloud**: Remix a dashboard into a narrative scroll story or a short visual draft, and listen via built-in read-aloud support.
- **Exports**: Export to **PDF**, standalone **HTML**, or **JSON** from **Share → Export**, plus portable `.zip` archives. The PDF is a file made right in the page (paper-size sheets, the light look, selectable text, clickable links); **Print…** opens the browser's print dialog when you want to print or choose the paper and margins yourself.

- **Chart links** open a card even on another tab. Readers with access can return to the same place.
- **Follow a collaborator** to see their tab and scroll position. While the agent works, you can also follow the paragraph or chart it changes.
- **Editor language** follows the browser's language, the one chosen in [Settings → Language](../settings.md#settings-on-the-home-page), or that of [the app that shows it](../library.md): English and 35 additional languages. To choose another, add it to the address, for example `?lang=fr-FR` before a link's fragment for French. The dashboard text, data and scripts stay as written.

## How to use (for users)

### Create a dashboard or report
```text
/open-artifacts data a monthly signups and retention dashboard from ./signups.csv
/open-artifacts data a live weekly engineering KPI scorecard querying our postgres MCP connector
/open-artifacts data an interactive scroll story analyzing Q3 revenue by region
```

### Explore, filter & revise
- **Inspect provenance**: Open the **Sources** side panel to verify queries, attached files, and refresh timestamps.
- **Filter & edit copy**: Use interactive filters on the page, click text to hand-edit copy, or start an empty dashboard from the page: pick a format, add CSV/TSV/JSON/Excel files with **Import a file** (each is listed by name once stored, and can be removed), then press **Build** to send your agent both. When no agent has the dashboard yet, the page says the request waits; **Ask Agent** hands it to a session or gives the prompt to paste into one.
- **Remix or refine with your agent**: Pin comments on charts or numbers and click **Send to agent**, or remix a dashboard into a story/visual short.
- **Comment and annotate**: In comment mode (the **Comments** button, or C) click a card, chart, number or table to comment on it, or draw on the page with the annotation tools at the bottom: **Pen**, the shapes (rectangle, ellipse, arrow, line and numbered steps; keys P, R, O, A, L, T for text and V back to picking), **Text**, a colour, a width, undo and redo (⌘Z, ⇧⌘Z), **Clear all** and **Write comment**. Enter with a shape tool adds that shape in the middle of the dashboard as it shows; from the toolbar the tool keys, undo and redo, Delete and Esc work as they do on the page. While a drawing tool is in hand a press draws instead of filtering, opening a tooltip or drilling down; with the comment tool the page's own presses behave as before, and outside comment mode nothing changes. A mark stays selected: drag it, pull its handles, or press Delete. **Write comment** opens the comment beside the marks, saying how many; post it with words or the marks alone, and a comment on a chart or a value can take marks too (**Add marks**, at the top right of the comment box). Leaving comment mode with marks or words not posted asks first, naming what would be lost (**Keep editing** or **Discard**). **Discard** drops the marks and the words written with them, so the next comment starts empty; a comment set aside on its pencil pin keeps its words. From the keyboard, F6 goes from the page to the annotation toolbar (Tab gets there too); the arrow keys move along it to **Write comment**, Return puts the keyboard in the comment's field, Escape there closes the comment and comes back to the toolbar, and F6 on the toolbar goes back to where you were. Marks hang on the smallest card, chart, table or value they were drawn round, so they move with it when you scroll, when the window narrows and the cards reflow, and when the page changes above it; if it changed shape too much or is gone, the card says the place may have changed. A comment on something no longer on the page has no pin; click it in **All comments** and its card opens beside the list, saying that what it was on has been deleted. You can still read it, reply and resolve it there. The card always shows that picture as an attachment under the comment (a reply with marks shows its own); click it to see it full size. Each thread has a number on its pin, its card and in **All comments**, where one with marks shows a thumbnail. If the picture can't be taken (a frame, a video or a chart drawn from another site shows there), choose **Try again** or **Post without picture**. Your agent receives the number, what the comment is on (its id or selector and box, the tab, the filters you had changed and when the data was loaded), the marks in words (a bar by its chart and row, a table row or cell) and the picture.
- **Bring a Claude dashboard over**: A dashboard on claude.ai cannot be copied from its link: its layout and data stay on claude.ai, and its numbers are fetched with each viewer's own connectors. Ask an agent to rebuild it here as a data dashboard from the same sources or files. On claude.ai, its Export menu saves a JSON file that lists its sources, which you can give the agent.
- **Export**: Open **Share → Export** to download PDF, HTML, or JSON, or pick **Print…** for the browser's print dialog. The PDF shows the dashboard as it is now (the open tab, the filters in effect) at the width you see it: upright sheets for a narrow dashboard, sheets on their side for a wide one, US Letter or A4 by your browser's language. A box that scrolls on screen (a long table) is printed whole, and a card stays on one sheet when it fits.

### Navigate and discuss a long dashboard

- Press Ctrl+F (⌘F on Mac) to search visible text. Select text first to use it as the query. Enter and Shift+Enter move between matches. Ctrl+/ or ⌘/ opens shortcut help.
- Pick a point, drag across adjacent cells or select part of a sentence. Open the source, comment or ask a question. The choices depend on the selection and your permissions. A chart question can include the label and value you clicked.
- Expand **Query** in **Sources**. Point to a parameter or focus it with the keyboard to highlight each reference. Use **Show rules** while editing to check the limits. Readers can vary shared parameters within those limits.
- While editing, press Shift+F10 for card actions. Preview style changes in **Properties** and reset individual settings to inherit their base values.
- Pick a collaborator in the people menu or invite others with **Follow me**. Scroll, touch the page or press Escape to stop. A reader can decline an invitation.
- **Share** calls out a draft you are viewing before showing connector notices. **Publish** asks first when the draft includes other people's edits. Review who can see full query results before sharing access.
- Embed the whole page with `#view-inline` or a single chart with a card address such as `#traffic`. A read-only embed allows filtering, rejects saves and grants no additional access.

## How to use (for agents)

- **Type ID**: `data` (`type_url: "open-artifacts://type/data"`)
- **Storage model**: Live JSON document store under `<root>/db/`:
  - `db/dash/meta.json` — `{title, lang?}`
  - `db/dash/params.json` — filter defaults
  - `db/dash/look.json` — ready-made look or installed design system
  - `db/dash/settings.json` — freshness/update settings
  - `db/datasets/<id>.json` — dataset definitions (`source`: `call` or `file`, `title`, `description`, `langs`, `updated`, `fixed`)
  - `db/files/index.html.json` (and supporting `files/*`) — HTML/CSS/JS + `d3` page source

### Workflow & commands

| Task | Under daemon (MCP tools) | Standalone CLI (`artifact-types/data/scripts/cli.mjs`) |
| --- | --- | --- |
| Create | `Artifact {action: "publish", type_url: "open-artifacts://type/data", title, open: "after_first_write"}` | `open-artifacts open <root> --type data --title "<title>" --json` |
| Read store | `ArtifactData {action: "list" \| "get", url, ...}` | `open-artifacts read-db <root> [path] [--text]` |
| Write / edit | `ArtifactData {action: "batch" \| "set" \| "update" \| "str_replace", url, ...}` | `open-artifacts write-db <root> '<writes>'` (supports `{"$file":"..."}`) |
| Upload data file | `Artifact {action: "call", url, name: "upload", args: {file: "<abs path>"}}` | `open-artifacts upload <root> <file>... [--name N]` |
| Validate + runtime check | `Artifact {action: "call", url, name: "check"}` | `open-artifacts check <root>` |
| Inspect view/selection | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root>` |
| Reveal a chart | `Artifact {action: "call", url, name: "show", args: {at: ["traffic"], in: "breakdown"}}` | `open-artifacts show <root> --at traffic --in breakdown` |
| Stop locating | `Artifact {action: "call", url, name: "show", args: {done: true}}` | `open-artifacts show <root> --done` |

### Key rules for agents
1. **Read-only queries by default**: Only store read-only MCP connector calls unless the user explicitly approves a write call after seeing it. Never read `env`/`headers` from `connectors.json` and never modify `connectors.json`.
2. **Preserve freshness & honesty**: Use live queries (`kind: "call"`) for changing data and attached files (`kind: "file"`) for static uploads; always set `updated: {at, by}` on file datasets, with `at` the current time in ISO, including the hour and `Z` or an offset (`check` warns of a bare date). When attaching a file, inform the user that everyone who opens the dashboard can read the whole file.
3. **Pass `if_match`** on `set`/`delete` of existing documents (or use `str_replace` for surgical edits to `files/index.html`).
4. Run `check <root> --json` for file findings and `pageCheck`. A first visit between turns reports only failures. For a stale report, keep the page visible, retry after about ten seconds and also inspect `data/users/owner/runs`.
5. Put `data-embeddable` and a stable unique `id` on a wrapper with the title, plot and legend. Leave cards in the DOM on hidden tabs. Connect tab buttons to panels with `aria-controls`.
6. Respect the selected range. Visible rows and columns start at 1, the header is row 0, and `toRow` and `toColumn` include the final cell. `part` indicates a text span. The optional `filters` on `show` temporarily affect the owner's live page. An empty object restores defaults.
7. Where a certified query catalog is available, check that its definition fits. Identify independently computed figures. For `kind: "call"` use the tool's quoting in query text and restrict values with `source.rules`.
8. **Generated media.** Your instructions start with what you can generate now. Charts come from the data, never from a picture source; a transcript can turn a recording or a video the person gives you into text to work from.

For dataset schemas, filters, looks, design systems, and remix formats, read [artifact-types/data/SKILL.md](../../artifact-types/data/SKILL.md) and `artifact-types/data/reference/`.
