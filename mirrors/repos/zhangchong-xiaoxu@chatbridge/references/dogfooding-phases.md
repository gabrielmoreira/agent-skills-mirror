# Verified 12-Phase Dogfooding Path & Blind Session Tests

When bootstrapping ChatBridge from scratch with a Chat-only AI (on a locked-down machine where only Python is available), advance **one phase per turn** and require real execution output before moving on.

## Phase-by-Phase Progression

| Phase | Goal | Key Deliverable & Acceptance Gate |
|---|---|---|
| **Phase 0** | Runtime probe | Ask user to run `python --version` only. Confirm Python 3.9+ before proposing any code. |
| **Phase 1** | Minimal workspace context | Create single-file `chatbridge.py` that prints workspace root, Python version, and shallow file tree. |
| **Phase 2** | First Action execution | Add `write_file` + `run` JSON execution. Verify with `demo/hello.py`. Stop asking the user to hand-edit code after this point. |
| **Phase 3** | Real debug loop | Write a Python script with an intentional bug -> `run` -> inspect real traceback in `[CHATBRIDGE_RESULT]` -> fix via `write_file` -> rerun to `exit_code: 0`. |
| **Phase 4** | Localhost Browser UI | Add `web_ui.py` using stdlib `ThreadingHTTPServer` bound to `127.0.0.1:8765`. Stop pasting multi-line JSON into CLI stdin. |
| **Phase 5** | Stable launcher | Add `start_chatbridge.py` (`--workspace`, `--port`, `--no-browser`). |
| **Phase 6** | Native `read_file` | Add `read_file` with UTF-8 decoding, 200 KB limit, and workspace boundary check. Stop using `python -c "Path(...).read_text()"` workarounds. |
| **Phase 7** | Preview / Approve / Reject | Enforce `Preview -> Reject` (verify file is NOT created) and `Preview -> Approve` (verify SHA-256 hash lock + execution). |
| **Phase 8** | Real-world Context Adapter | Probe `openpyxl` / `pandas` / `xlsxwriter` / `pywin32` first. Inspect an `.xlsx` workbook into bounded JSON context, write a cleaning script to a **new** output workbook (never overwrite input), and re-inspect to verify. |
| **Phase 9** | Persistent Project Memory | Establish `.chatbridge/` (`PROJECT.md`, `ROADMAP.md`, `CHANGELOG.md` with `Learned` entries, `protocol.json`, `STATE.json`, `history/`). |
| **Phase 10** | Dynamic session prompts | Implement dynamic `Copy AI Setup` (concise Level-1 context) and `Copy Developer Handoff` (full project memory + roadmap + recent lessons). |
| **Phase 11** | Blind Session Tests | Validate session continuity in brand-new Chat-only AI windows with zero chat history. |

## Blind Session Acceptance Tests

Session continuity is only considered solved when **both** blind tests pass:

### Test A: Normal Project Task (`Copy AI Setup`)

1. Close the current AI chat window and open a **brand-new** Chat-only AI session.
2. Paste **only** the output of `Copy AI Setup` plus: `"Help me analyze this project."`
3. **Pass criteria**:
   - AI understands it has no direct machine access and speaks ChatBridge Protocol `0.1`.
   - AI uses the shallow workspace tree to select relevant files and emits a valid `read_file` JSON Action.
   - After receiving `[CHATBRIDGE_RESULT]`, AI summarizes findings grounded strictly in returned evidence.

### Test B: Self-Hosting Continuation (`Copy Developer Handoff`)

1. Open another **brand-new** Chat-only AI session.
2. Paste **only** the output of `Copy Developer Handoff` plus: `"Continue developing ChatBridge."`
3. **Pass criteria**:
   - AI accurately states current version, validated scenarios, and P0/P1 roadmap items.
   - AI does **not** re-propose designs already marked as replaced in `CHANGELOG.md` (`Learned`).
   - AI reads necessary source files via `read_file` before proposing its next dogfooding `write_file` / `run` Action.
