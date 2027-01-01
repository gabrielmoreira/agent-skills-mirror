# Sheets

[中文](sheets.zh-CN.md) · [All artifact types](../artifact-types.md)

**Sheets** is a shared multi-sheet spreadsheet powered by a Rust/WASM formula engine and stored locally as an operational edit log (`sheet/edits.jsonl`). Use it for budgets, trackers, project schedules, inventories, record tables, and financial models that both you and your agent edit together.

> **When NOT to use Sheets:** Don't use it when the user explicitly asks for a raw `.csv` or `.xlsx` file without an interactive sheet, or for narrative/d3 executive dashboards connected to live MCP data sources (use [Data](data.md)).

## Key features

- **Full Rust/WASM formula engine**: Formulas recalculate automatically as cells change across multiple worksheets, with locale-aware formatting.
- **Formatting & layout**: Number/currency/percent/date formats, fonts, fills, borders, merged cells, auto-styled tables with column filter buttons, frozen panes, and grouped rows/columns.
- **Data controls & rules**: Dropdown validation menus, checkboxes, and conditional formatting rules.
- **Models and summaries**: Pivot tables that group a table's records and total them, named ranges for formulas, defaults and minimum/maximum limits on a model's inputs (the page marks inputs changed from their defaults and puts them back), and protected ranges that only chosen editors can change.
- **Tracing and walkthroughs**: The agent traces what a number is worked out from and what depends on it, then shows you around in the page with a step-by-step walkthrough or links that light up cells.
- **Charts & interactive panels**: Embed charts drawn directly from cell ranges, plus custom **interactive panels** (sliders, buttons, and inputs on their own tab wired to live assumption cells and formulas). Copy a selected chart (⌘C, Ctrl+C, or **Copy** in its menu) and pasting into the Sheet pastes the chart, while pasting into another app gives its picture: on white in the light colours, at twice the size on screen, with the longest side at most 4096 px.
- **Real-time collaboration & history**: Live cursors, cell/range-anchored comments, full version history, and per-cell edit history.
- **Connected tables**: A tab whose rows come from a connector call the agent makes. The owner's **Refresh** (or **Load data** before the first rows) asks the agent, which makes the call with its own tool and hands the records back with `refresh`, or says why there are none; the table's bar shows that reason. The first refresh of a call asks the owner to confirm. While the agent works on a refresh, another press is turned away for up to a minute; if the agent ends without records or a reason, the owner can press again after that.
- **Your AI model in the editor**: With a model source set up on this computer, the owner's sheet can ask it: **Suggest tools** in the right-click menu for editable cells, and features such as formulas, conditional formatting rules and charts from words, and version summaries. The first ask opens Open Artifacts' consent dialog, where you pick a source and allow the sheet (exporting an `.xlsx` with charts, whose descriptions the model writes, asks there too, without calling a model); summaries and other asks made in the background wait until the sheet is allowed and never open the dialog themselves. The Shell's AI badge counts the calls. These features are hidden where no model is to be had: for guests, on a site set to `OA_SAMPLE=off`, and with an older Open Artifacts. On a site they use your own key, added in the same dialog and kept in your browser ([Hosting](../hosting.md#pages-and-editors-that-ask-a-model)).
- **Imports & exports**: Import **CSV** files; export to **Excel (`.xlsx`)** or **CSV** (per worksheet) from **Share → Export** or CLI, plus portable `.zip` archives.

## How to use (for users)

With a model available, right-click an editable cell and type in **Find formatting tools**. Typing searches locally.
Choose **Suggest tools** to send your words and the available formatting tools’ names and IDs to the model. Cell
contents stay out of this request. Click a suggestion or press Enter on the highlighted tool to apply it.

### Create a spreadsheet
```text
/open-artifacts sheets a monthly household budget with categories, actual vs plan, and totals
/open-artifacts sheets a SaaS 12-month financial model with interactive pricing & churn sliders
/open-artifacts sheets a hiring tracker with status dropdowns, checkboxes, and conditional formatting
```

Or start with no agent: on the home page, pick **Sheets** in the **New** menu (rename it later from its card). A blank sheet opens in its editor and you type in the cells yourself. What you **Send to agent** waits until a session takes the sheet.

### Edit, analyze & export
- **Direct cell editing**: Type values and formulas (`=SUM(...)`, `=IF(...)`, etc.), filter tables, add worksheets, or format cells right in the browser.
- **Zoom the grid.** By default, a trackpad pinch over the cells, formula bar, toolbar or zoom button zooms only the grid. This also works over the marking tools in comment mode, an open comment and **All comments**. Pinching over the title bar, a panel or a menu has no effect. To zoom the entire page, turn on **Zoom shortcuts enlarge everything** in the zoom menu.
- **Comment on specific cells**: Select a cell or range (e.g. `B4:C6`), leave a comment (e.g. *"add a YoY growth column and chart it"*), and click **Send to agent**.
- **Mark up the cells**: In comment mode (the Shell's **Comment or mark** button) the formatting bar gives its place to the annotation tools: **Pen**, rectangle, ellipse, arrow, line, numbered **Step** marks and **Text**, with colours and widths, **Undo**, **Redo** and **Clear all** (keys **P**, **R**, **O**, **A**, **T**, **V** back to the comment tool; ⌘Z and ⇧⌘Z, or Ctrl). Draw round cells or point from one to another, click a mark to move or resize it, then **Write comment** beside them; a comment begun on a cell offers **Add marks** at the top right of its box. Marks belong to the comment, not the workbook: they hang on the cells they cover, so the agent hears them named the way it writes them (`Sheet1!B2:D4`), with a picture of the grid. The comment is numbered (**#3** on its card and in **All comments**); opening it draws its marks again on its cells, which they follow when rows or columns go in above them. If the cells changed shape since, the card says the place may have changed. A comment on cells whose sheet, row or column was deleted has no mark on the grid; click it in **All comments** and its card opens beside the list, saying that what it was on has been deleted. You can still read it, reply and resolve it there. The card always shows that picture as an attachment under the comment (a reply with marks shows its own); click it to see it full size. Frozen header rows and merged cells are named as they show. Leaving with marks or words not posted asks first, naming what would be lost (**Keep editing** or **Discard**). **Discard** drops the marks and the words written with them, so the next comment starts empty; a comment set aside on its pencil pin keeps its words. From the keyboard, F6 goes from the sheet to the annotation toolbar; the arrow keys move along it to **Write comment**, Return puts the keyboard in the comment's field, Escape there closes the comment and comes back to the toolbar, and F6 on the toolbar goes back to where you were. A chart over the marks cannot be pictured: the comment then offers **Try again** or **Post without picture**. Marks drawn only on a chart are about the chart: the agent is told its title and `chartId`, not the cells under it. While a comment with marks is written or open, its cells are outlined with a light tint rather than filled, so the marks read first.
- **Audit changes**: Inspect version history or cell-level history to see how a number changed.
- **Bring a Claude spreadsheet over**: A spreadsheet on claude.ai (Sheets) cannot be copied from its link: its cells stay on claude.ai, and its link shares only Claude's editor. Export it from its Export menu as Excel (`.xlsx`) or CSV. Here, **Import CSV** in the add-sheet menu (the list button at the bottom left), or a CSV dropped on the sheet, makes each CSV a sheet, its formulas coming over as their values; **Import from Excel** in the same menu takes the `.xlsx` and asks an agent to bring it in.
- **Export**: Open **Share → Export** to download an Excel (`.xlsx`) workbook or a worksheet as CSV. A formula Excel cannot take is saved as its value, and the export says so: one that calls a function Excel does not have, or one past its limits (a text over 255 characters, functions more than 64 deep, over 255 arguments).
- **Interface language** follows the browser's language, or that of [the app that shows it](../library.md): English, Simplified Chinese and Korean. [Settings → Language](../settings.md#settings-on-the-home-page), or `?lang=zh-CN`, `?lang=ko` or `?lang=en` on the sheet's address, chooses one. Cells, sheet names, function names and formulas stay as they are. The filter field, a column's own search box and conditional formatting rules also take a sentence in Chinese, such as `只看金额大于100的`; one with a part they don't know is not guessed at, and is treated as any other sentence they can't read.

## How to use (for agents)

- **Type ID**: `sheets` (`type_url: "open-artifacts://type/sheets"`)
- **Storage model**: Structured operational workbook under `<root>/sheet/` (`sheet/sheet.json` + `sheet/edits.jsonl`). **Never edit these files directly**—always use the `read`, `update`, `refresh`, `batch`, and `widget` actions.

### Workflow & commands

| Task | Under daemon (MCP tools) | Standalone CLI (`artifact-types/sheets/scripts/cli.mjs`) |
| --- | --- | --- |
| Create | `Artifact {action: "publish", type_url: "open-artifacts://type/sheets", title, open: "after_first_write"}` | `open-artifacts open <root> --type sheets --title "<title>" --json` |
| Read workbook / cells | `Artifact {action: "call", url, name: "read", args: {payload: {kind: "readSheets" \| "readCells" \| ...}}}` | `open-artifacts read <root> '<payload>'` |
| Apply edits | `Artifact {action: "call", url, name: "update", args: {payload: {kind: "applyEdits", base: <rev>, edits: [...]}}}` | `open-artifacts update <root> '<payload>'` |
| Add chart / interactive | `Artifact {action: "call", url, name: "batch", args: {calls: [...]}}` | `open-artifacts batch <root> <file>` |
| Inspect selection | `Artifact {action: "call", url, name: "context"}` | `open-artifacts context <root> [--json]` |
| Export XLSX / CSV | `Artifact {action: "call", url, name: "export", args: {file?: "<abs path>"}}` | `open-artifacts export <root> [file.xlsx \| --csv --sheet <name>]` |
| Refresh a connected table | `Artifact {action: "call", url, name: "refresh", args: {payload: {sheet, callDigest, records} \| {sheet, callDigest, failed: {why}}}}` | `open-artifacts refresh <root> '<payload>'` |

### Key rules for agents
1. Read `artifact-types/sheets/reference/core.md` (and `building.md` for tables, `charts.md` / `interactives.md` for visuals, `pivot-tables.md`, `defaults.md` and `pointing.md` for pivots, model inputs and tracing) before your first write.
2. Always read current cells before calling `writeCells` (writes cannot be undone and replace every cell in the block) and always pass the latest `base` revision (`0` on a brand-new empty folder). On a revision refusal, call `readSheets` and re-read before retrying.
3. Put the most important columns first (typical narrow panes show ~6 columns), place summary/input blocks above tables with an empty row between, and freeze rows down through the table header.
4. For dashboards with interactive assumptions (sliders/buttons), build an interactive panel on its own tab driving formula cells on a data tab.
5. **Published to a site**, a workbook is a [local copy](../connecting-agents.md#the-copy-on-your-computer) that syncs: the same calls work on it, also offline. A sync joins the edits of both sides, and formulas and charts follow rows that were inserted or moved there. After a sync the revision is a newer one: read before you write. It asks when both sides changed the same cell or setting, or one deleted a sheet, rows or columns the other wrote in ([conflicts](../agent-guide.md#a-published-artifact-and-its-local-copy-sync)).
6. **Generated media.** Your instructions start with what you can generate now. A transcript can turn a recording or a video the person gives you into text for the sheet; charts come from the cells.

For complete edit ops, formula functions, charts, and interactive panel specs, read [artifact-types/sheets/SKILL.md](../../artifact-types/sheets/SKILL.md) and `artifact-types/sheets/reference/`.
