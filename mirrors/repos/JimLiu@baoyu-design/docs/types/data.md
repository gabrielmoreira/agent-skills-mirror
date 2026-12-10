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
- **Hand editing, looks & Design Systems**: Users can edit words directly on the page, switch ready-made visual looks, or install a [Design System](design-system.md).
- **Pages from claude.ai dashboards**: A dashboard page brought over from claude.ai keeps its styles as written. Its `--cds-*` and `--font-anthropic-*` names stand for the dashboard's own tokens, so it follows light and dark and any look; `check` reports a claude.ai name that has no counterpart here.
- **One shared draft**: Everyone who can edit the dashboard works in one autosaved draft that others see only once it is published. An agent's turn is published when it ends unless **Auto-publish** is off in the Published menu, someone else's changes are in the draft too, or the dashboard changed since the draft began; then it waits for **Publish**. The Published menu also has Revert and See history, a discarded draft can be restored from History, and viewers can open the draft with **See draft**.
- In **Published → See history**, owners and editors can choose **Add a note** on a version. Choose **Edit note** to revise it, or clear the text and save to remove it. When the 500-version limit is reached, older versions without notes are removed first.
- **Shared connector access**: In Sources, a connector's *Load data using* can be switched from *Each viewer* (only the owner's page runs its live queries) to *Your access*: the owner's computer approves the exact calls the dashboard's datasets make and runs them for everyone who opens it, a filter's values within its rules, each answer reused for at least five minutes. The approval stays on the owner's computer, never in the artifact or a published copy. `read.sheet` reads the cells a Sheets connector returns.
- **Remix & Read-aloud**: Remix a dashboard into a narrative scroll story or a short visual draft, and listen via built-in read-aloud support.
- **Exports**: Export to **PDF**, standalone **HTML**, or **JSON** from **Share → Export**, plus portable `.zip` archives. The PDF is a file made right in the page (paper-size sheets, the light look, selectable text, clickable links); **Print…** opens the browser's print dialog when you want to print or choose the paper and margins yourself.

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
- **Bring a Claude dashboard over**: A dashboard on claude.ai cannot be copied from its link: its layout and data stay on claude.ai, and its numbers are fetched with each viewer's own connectors. Ask an agent to rebuild it here as a data dashboard from the same sources or files. On claude.ai, its Export menu saves a JSON file that lists its sources, which you can give the agent.
- **Export**: Open **Share → Export** to download PDF, HTML, or JSON, or pick **Print…** for the browser's print dialog. The PDF shows the dashboard as it is now (the open tab, the filters in effect) at the width you see it: upright sheets for a narrow dashboard, sheets on their side for a wide one, US Letter or A4 by your browser's language. A box that scrolls on screen (a long table) is printed whole, and a card stays on one sheet when it fits.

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

### Key rules for agents
1. **Read-only queries by default**: Only store read-only MCP connector calls unless the user explicitly approves a write call after seeing it. Never read `env`/`headers` from `connectors.json` and never modify `connectors.json`.
2. **Preserve freshness & honesty**: Use live queries (`kind: "call"`) for changing data and attached files (`kind: "file"`) for static uploads; always set `updated: {at, by}` on file datasets, with `at` the current time in ISO, including the hour and `Z` or an offset (`check` warns of a bare date). When attaching a file, inform the user that everyone who opens the dashboard can read the whole file.
3. **Pass `if_match`** on `set`/`delete` of existing documents (or use `str_replace` for surgical edits to `files/index.html`).
4. Always run `check`—it validates both document schemas and runtime errors reported by the open page.

For dataset schemas, filters, looks, design systems, and remix formats, read [artifact-types/data/SKILL.md](../../artifact-types/data/SKILL.md) and `artifact-types/data/reference/`.
