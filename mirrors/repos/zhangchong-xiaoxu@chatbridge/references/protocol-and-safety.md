# ChatBridge Protocol `0.1` & Safety Model

Single machine-readable source of truth: [../.chatbridge/protocol.json](../.chatbridge/protocol.json).

## 1. Execution State Machine

Every batch submitted to ChatBridge follows a strict six-stage pipeline:

```text
Paste ──▶ Parse & Schema Validate ──▶ Preview (Zero Side Effects) ──▶ Human Approve / Reject ──▶ Execute ──▶ [CHATBRIDGE_RESULT]
```

- **Preview never mutates files or spawns commands.**
- **SHA-256 Preview Lock**: `preview()` normalizes the validated JSON payload and computes a canonical SHA-256 `preview_hash`. `approve_and_execute()` verifies both that `preview_hash` was previously previewed and that the raw text in the UI has not been edited since Preview.
- **Reject Guarantee**: Clicking `Reject` discards the pending preview token and returns a `[CHATBRIDGE_RESULT]` marking every step `rejected_by_user` with zero filesystem or process side effects.

## 2. Core Actions

Do not expand Core for domain-specific file formats. Core stays at three general-purpose primitives:

| Action | Required Fields | Optional Fields | Behavior & Limits |
|---|---|---|---|
| `read_file` | `path` | `max_bytes` (`204800`) | Reads UTF-8 text strictly inside workspace. Rejects binary files and files exceeding `max_bytes` (200 KB cap). |
| `write_file` | `path`, `content` | — | Preview displays `CREATE` or `MODIFY`, target path, byte count, and unified diff (`difflib.unified_diff`). Execution automatically snapshots the prior file (or records creation) under `.chatbridge/backups/<batch_id>/` before writing UTF-8 bytes. |
| `run` | `command` | `timeout_seconds` (`60`, max `600`) | Preview displays exact command, timeout, working directory, and explicit current-user permission warning. Execution captures `exit_code`, `stdout`, and `stderr` (truncated cleanly at 24,000 chars each). |

## 3. Workspace & Sensitive-File Guardrails

1. **Workspace Containment**:
   - Absolute paths (`/etc/passwd`, `C:\Windows\...`), Windows drive-prefixed paths, null bytes, and parent traversals (`../../outside`) are rejected during `parse_and_validate()` via `Path.resolve().relative_to(workspace_root)`.
2. **Sensitive File Policy**:
   - Reads and writes matching `.env`, `.env.*`, `*.pem`, `*.key`, `*.p12`, `*.pfx`, `id_rsa*`, `id_ed25519*`, `*credentials*`, `*secret*`, `env_config.yaml`, or internal `.chatbridge/backups/` are blocked before preview.
3. **Automatic Backup & Rollback**:
   - Every `write_file` batch writes `.chatbridge/backups/<batch_id>/manifest.json`.
   - Running `python chatbridge.py rollback` (or clicking **Rollback Last Write** in the Browser UI) restores modified files to their exact pre-batch bytes and deletes newly created files in reverse order.

## 4. Context Adapters vs. Core Protocol

Binary or structured formats should be converted into bounded text/JSON context by standalone scripts in `scripts/`:

- `scripts/inspect_env.py`: Checks Python version, standard library modules, CLI binaries on `PATH`, and optional Python packages (`openpyxl`, `pandas`, `xlsxwriter`, `pywin32`, etc.) without assuming anything is installed.
- `scripts/inspect_excel.py`: Inspects `.xlsx` workbooks read-only — uses `openpyxl` when installed (sheets, dimensions, headers, sample rows, null counts, categorical counts, formulas, merged cells, hidden sheets, freeze panes, auto-filters) and automatically falls back to Python's built-in `zipfile` + `xml.etree.ElementTree` when `openpyxl` is absent.
