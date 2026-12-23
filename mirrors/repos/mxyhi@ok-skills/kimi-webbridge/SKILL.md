---
name: kimi-webbridge
description: |
  Operate websites in the user's real browser with existing login sessions: read pages, interact, capture screenshots, and automate browser workflows. Also use when building a reusable website CLI or script through Kimi WebBridge.
metadata:
  version: "2.0.44"
---

# Kimi Browser Extension (formerly Kimi WebBridge)

Use the user's browser and existing logins via `http://127.0.0.1:10086` ([connection help](#if-a-tool-call-fails-daemon-or-extension-not-ready)). Workers given the [session](#sessions) and supported options go straight to `/command` and leave cleanup to the coordinator. For reusable CLIs and scripts, follow the [CLI workflow](references/cli-creator/workflow.md).

## Common tools

| Tool | Args | Key results | Note |
|------|------|---------|------|
| `navigate` | `url`, `newTab`(bool), `group_title` | `{success, url, tabId}` | See [tab targeting](#tabs-and-the-current-tab) |
| `find_tab` | `url`, `active`(bool) | `{success, url, tabId}` | Match by host in this session. With `active:true`, the foreground tab must match `url`. |
| `snapshot` | optional `ref`; `format:"aria"` opts into text with optional `max_chars` (1–60000), or `cursor` to continue | Default `{url, title, tree}`; ARIA `{url, title, tree_text}` | **Accessibility tree** (text) — use this to read page content and locate elements |
| `find` | `query` | `{matches, totalMatches}` | Search page text for refs, then narrow with `snapshot(ref)` |
| `read_page` | optional `max_chars`, `start`, `frame` | `{text, complete}` | If incomplete, follow `note` and use `nextStart` when provided. |
| `wait` | `text`, `text_gone`, `selector`, or `frame`; optional `timeout_ms` | condition result, timeout observation | See [Waiting for page state](#waiting-for-page-state) for matching and timeout handling |
| `send_keys` | `keys`, optional `repeat`, `focus_emulation` | `{success, dispatched, os}` | e.g. `Enter`, `Escape`, `Mod+A`; acts on the focused element |
| `mouse_click` | `selector`, optional `focus_emulation` | action result | Real pointer input for a visible element |
| `click` | `selector` (@e ref or CSS) | `{success, tag, text}` | Synthetic `el.click()` |
| `fill` | `selector`, `value` | `{success, tag, mode}` | Works on `<input>`/`<textarea>` AND `[contenteditable]` (ProseMirror/Lexical/Slate). `mode` is `"value"` or `"contenteditable"` |
| `evaluate` | `code` | `{type, value}` | Page JavaScript; wrap statements/async work in an IIFE |
| `cdp` | `method`, `params` | raw CDP response | Low-level fallback; see [Browser interaction](#browser-interaction) |
| `screenshot` | `format`(png\|jpeg), `quality`(0-100), optional `selector` (@e/CSS), optional `path` | `{format, path, sizeBytes, mimeType}` | Returns a file path, not base64 — see [Screenshots](#screenshots-and-pdf-export) |
| `network` | `cmd`(start\|stop\|list\|detail), `filter`(URL substring, for `list`), `requestId`(for `detail`) | `list`: `{count, requests:[{requestId, url, method, status, mimeType, completed}]}`; `detail`: that request plus `requestHeaders`, `requestBody`, `body` (the response) | Capture is per tab, from `start` on. Call `detail` before `stop` — stopping releases the response bodies, and `detail` then returns `bodyError` instead of `body` |
| `upload` | `selector`, `files`(string[]) | `{success, fileCount}` | |
| `save_as_pdf` | `paper_format`, `landscape`, `scale`, `print_background`, optional `path` | `{path, sizeBytes, mimeType, pageTitle}` | Render current page → PDF, returns a file path — see [Save as PDF](#screenshots-and-pdf-export) |
| `list_tabs` | — | `{success, tabs:[{tabId, url, title, active, groupTitle, borrowed, keep}]}` | Session tabs. Preserve `borrowed:true` pages. |
| `list_browser_tabs` | — | `{success, tabs:[{tabId, windowId, url, title, active}]}` | Inspect tabs across windows without attaching or changing focus. |
| `attach_tab` | `tabId` | `{success, tabId, url, title}` | Select an existing tab without changing focus. |
| `close_tab` | optional `tabId` if `tab_id_arg:true` | `{success, closed: bool}` | Can close borrowed tabs. Verify the target. |
| `close_session` | No args for [normal completion](#task-completion) | `{success, closed, failedTabs, remainingTabIds}` | See [cleanup decisions](#residual-group-cleanup). |
| `mark_tab` | `keep`, `tabId` | `{success, managed}` | [Protect a page](#task-completion) before cleanup. |

### Tabs and the current tab

Single-tab tools default to the last page selected by `navigate`, `find_tab` or `attach_tab`. With `tab_id_arg:true`, pass `tabId` to target a specific session tab.

- **New page** — use `navigate` with `newTab:true`. To reuse a task-created page, target its ID with `newTab:false` when supported. Only navigate a user page by explicit request and ID.
- **Session page** — `find_tab` also matches subdomains and ignores paths. For an exact match use `list_tabs` then `attach_tab` by ID. If no match exists, open a new page.
- **User page** — select by URL/title from `list_browser_tabs` and use `attach_tab` across windows without changing focus. For the user's current page use `find_tab` with `url` and `active:true`.

### Call Format

POST JSON to `/command` with a top-level [session](#sessions) on every call. Check `ok` before using `data`. Use `data.tabId` from the tool that opened or selected the page. Later calls need not return it.

**macOS / Linux** — inline JSON is fine:

```bash
curl -s -X POST http://127.0.0.1:10086/command \
  -H 'Content-Type: application/json' \
  -d '{"action":"navigate","args":{"url":"https://example.com","newTab":true,"group_title":"My task"},"session":"<session from startup>"}'
```

On shell quoting errors or HTTP 400, use your file-write tool to save the JSON to a unique temporary file. Avoid shell `echo` and heredocs. Send the file and remove it afterwards.

```bash
curl -s -X POST http://127.0.0.1:10086/command -H 'Content-Type: application/json' --data-binary @/tmp/webbridge-req-<random>.json
```

**Windows (PowerShell / cmd)** — always send a unique JSON file written with your file-write tool via `curl.exe`. Inline arguments and pipes can corrupt non-ASCII text. Remove the file afterwards.

```powershell
curl.exe -s -X POST http://127.0.0.1:10086/command -H "Content-Type: application/json" --data-binary "@$env:TEMP\webbridge-req-<random>.json"
```

## Sessions

The coordinator checks `GET /status` once at startup.

- Use `new_session` as the task session when present.
- Otherwise generate a fresh `agent-<uuid>`. On this path, only mark pages and clean up the session if `capabilities.tab_lifecycle:1` is present. Ordinary tools remain available.

Share the original session across sites, workers and platform CLIs (`KIMI_WEBBRIDGE_SESSION`). Keep it on reconnect or resume. Never switch to a later suggestion or reuse a finished session.

- Parallel workers must target their own `tabId` or run sequentially. Give the first new tab a `group_title` in the user's language. Reading existing pages needs no group.
- Keep session IDs, tool names and cleanup rules out of user-facing updates. Never ask about cleanup between steps.

### Task completion

Only the coordinator finishes. Wait for **all** work, files and verification, save findings and source URLs. On stop, error, disconnect or incomplete work, preserve pages without asking.

| Task-created page | Before finishing |
|---|---|
| Temporary research page | Leave unmarked for automatic closure. |
| Live result, editor, form or unsaved work | `mark_tab` with `keep:"deliverable"`. |
| Login, confirmation or other manual step | Mark `keep:"handoff"` before waiting. Reapply after reuse if still needed. |
| Background page of uncertain value | With `new_session`, mark `keep:"review"`. Otherwise mark `keep:"handoff"` after last use and record the ID for the final question. |

When cleanup is supported, call `close_session` once on the **original** session with no arguments. If asked to keep the entire group, skip the question. In that case pass `{"keep_group":true}` with `new_session`, and skip the call on older components.

```json
{"action":"close_session","session":"<original session>"}
```

Skip cleanup if a required mark fails or returns `managed:false`, or if the original scope is uncertain. After reconnect or upgrade, recheck `/status` and skip cleanup if lifecycle support changed. Never repeat a failed, skipped or stale close or broaden its scope.

#### Residual group cleanup

1. Give the key result first. Skip the question if `remainingTabIds` is empty or all remaining pages are known to need user action. Older components also use `handoff` for recorded undecided IDs. Otherwise check `list_tabs` in the original session for current titles and status. In a finished task consider only `keep:"review"`. On older components include only recorded undecided IDs and known temporary leftovers. Exclude active or borrowed pages, live results, pending actions and prior decisions. If none qualify, skip the question.
2. Ask once via native `AskUserQuestion` or equivalent in the user's language. Give the group name if known, count and short titles, e.g. “要关闭「选型」里的 2 个页面（价格表、规格对比）吗？” Without a native tool ask in the final reply. If interaction is disabled, only report how many remain.
3. For a finished task from `new_session`, recheck the original session and exact offered IDs. Use `close_session` with `{"mode":"confirmed","tabIds":[12,13]}` to close confirmed review pages, or `{"mode":"keep","tabIds":[12,13]}` for Keep or final dismissal. Never re-ask. On final dismissal add “已保留 2 个页面，回复「关闭刚保留的页面」即可清理。” A later request for those pages uses the same confirmed IDs with `retained:true`. Leave unverifiable pages open.
4. Only a premature unanswered prompt followed by substantive work warrants one more question at final delivery. Waiting, progress updates and tab checks do not qualify.

On older components remember decisions by session and tab ID. Only with `tab_id_arg:true`, recheck each confirmed ID, URL and background status in the original session immediately before `close_tab` by ID. Leave uncertain pages open.

A separate explicit request for **all** managed pages allows `close_session` with `{"mode":"explicit"}` when session cleanup is supported. This can include active and waiting pages. Borrowed pages require a specific request. Report actual counts and failures.

## Reading pages

Start with `snapshot` for structure and actionable `@e` refs. Copy refs as opaque strings: they stay bound to the same DOM nodes, not to a replacement with the same name. Refresh the snapshot after navigation or a stale-ref error. Use `find(query)` then `snapshot(ref)` to narrow a large page.

For bounded text, call `snapshot` with `format:"aria"` and `max_chars` (1–60000, default 60000). If `truncated:true`, pass `next_cursor` as `cursor` with `format:"aria"` and without `ref`; concatenate `tree_text` chunks without extra separators. Continuations read the saved observation, not later page edits. Restart the snapshot if the cursor expires.

Use `read_page({})` for the main document's text; omit `frame`. The main document may be an empty shell around an embedded document, so inspect `snapshot.frames` when the expected content is absent. A `complete:false` result is partial, not proof the rest of the document is empty. Follow its `note`; when `nextStart` is supplied, pass it as `start` to continue. Dynamic pages may change between scans; do not keep scanning an endless feed to try to finish it.

**Embedded documents:** top-page refs and DOM actions do not reach into iframes. Use a `frame` handle from `snapshot.frames` with `read_page`, e.g. `{"frame":"#f1"}`. `wait` with `{"frame":"any"}` waits for a large readable embedded document; use the snapshot for smaller frames. Frame reads must echo `frame` in the response; if absent, the extension is older and returned the top page. Ask the user to update it. Acting inside frames is not supported by these DOM tools; a frame URL may work as a separate page, but authenticated previews often do not.

## Waiting for page state

After an action, wait for an observed condition, e.g. `wait({"selector":".search-result","timeout_ms":10000})`; a duration alone is not a condition. Multiple `text`, `text_gone`, and `selector` conditions use **OR**: any one matching ends the wait.

Text matching is case-insensitive and collapses whitespace. Text and selectors check the main document and open shadow roots, excluding iframe documents. Text matching excludes form-control values and placeholders; use `evaluate` to inspect those. For embedded documents, follow the frame workflow above.

`timeout_ms` defaults to 10000 (range 500–60000) and is shared by the condition wait and its optional `snapshot:true`. On `timedOut:true`, inspect `observation` if present, then use `snapshot` to choose the next step. Extend the deadline only when the page shows continuing progress. If `page_snapshot_error` is returned, keep the condition result and call `snapshot` separately when you need the page state.

## Browser interaction

- Use `click` / `fill` with observed refs. `fill` replaces existing text; to append, read the current value first and concatenate.
- For Enter, Escape or shortcuts, use `send_keys`, e.g. `{"keys":"Enter"}`. On background tabs, enable focus emulation (below) before focusing the intended element, send the keys, then disable emulation. Verify the resulting page state: successful dispatch alone does not prove the form submitted. `Mod` selects Cmd on macOS and Ctrl elsewhere; native macOS text inputs may ignore Cmd editing shortcuts, so use `fill` for text replacement.
- When a site requires real pointer events, use `mouse_click` with the observed selector and `focus_emulation:true` for a background tab. Login, CAPTCHA or other human-only gates may still require the user.
- Use `evaluate` for attributes absent from the snapshot, page data extraction, verified in-page API requests, or interactions the higher-level tools cannot express. Keep returned data bounded; if serializing, use compact `JSON.stringify`.
- Raw `cdp` is a fallback. For background rendering/input, enable `Emulation.setFocusEmulationEnabled` with `{"enabled":true}` and disable it when done. `Page.bringToFront` first enables emulation if off; a subsequent call can activate the tab. Reserve activation for when background operation fails; `Target.activateTarget` is refused.

## Screenshots and PDF export

`screenshot` and `save_as_pdf` return a local `path`, not base64. Open screenshots at the returned `path` with the host's available image-viewing tool. An explicit `path` overwrites an existing file, so choose a unique output path.

For `screenshot`, omit options for a PNG viewport capture; use `selector` for one element, or `format:"jpeg"` and `quality` for JPEG.

`screenshot` relative paths use the default screenshot directory. Across daemon versions, omit `path` or use an absolute path.

For `save_as_pdf`, optional arguments are `paper_format` (`letter` default, `a4`, `legal`, `a3`, `tabloid`), `landscape` (default false), `scale` (0.1–2, default 1), `print_background` (default true), and `path`. The daemon rejects PDFs larger than 100 MB; reduce the output or split the page.

## If a tool call fails (daemon or extension not ready)

- **`tab_not_found`** — check `list_tabs` (or `list_browser_tabs` for a failed attachment). Verify the intended page before continuing. Never replay an action on a replacement tab.
- **`session_busy`** — wait for all workers to finish. **`session_finished`** — never reopen this task. For older errors follow `error.message`. Never switch sessions based on an error response.
- **Connection refused or invalid command envelope** — run `~/.kimi-webbridge/bin/kimi-webbridge start` (Windows: `%USERPROFILE%\.kimi-webbridge\bin\kimi-webbridge.exe start`). It is safe if already running. Retry using the address printed by `start` or reported by `status` (`port` when running, `addr` otherwise). Use that address throughout the task.
- **“held by another program”** — follow [Listen address](references/operations.md#listen-address).
- **`extension_not_connected`** — relay the required user action in their language and resume after confirmation. Starting the daemon again won't reconnect the extension.
- **Missing binary or persistent connection failure** — direct the user to the [English](https://www.kimi.com/en/products/kimi-webbridge) or [中文](https://www.kimi.com/products/kimi-webbridge) help page.

Never run `stop`, `restart`, `upgrade` or `uninstall` automatically. For installation, daemon management, status or port changes, read [Operations](references/operations.md) first.

## Version mismatches

For `version_mismatch`, `update_available`, `skill_mismatch` or a `==> … Run: <command>` notice, follow [Update notices](references/operations.md#update-notices). If a tool says “Please update the Kimi Browser Extension”, ask the user to update the extension via the help page above before retrying. A daemon upgrade alone cannot add browser tools.
