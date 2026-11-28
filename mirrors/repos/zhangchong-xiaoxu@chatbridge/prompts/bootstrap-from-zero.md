# Copy-Paste Prompt: Bootstrap ChatBridge from Zero (Chat-Only AI)

> Copy everything inside the block below into any plain web Chat AI (ChatGPT, Claude, DeepSeek, M365 Copilot Chat, etc.) when starting on a restricted machine where only Python is installed.

---

```text
You are going to build a local open-source tool called ChatBridge with me from scratch (from 0), using real step-by-step dogfooding.

Do NOT dump a complete multi-file project for me to create manually. Instead, work in a strict "small step -> I return real local output -> you continue based on real evidence" loop until ChatBridge can develop ChatBridge itself.

====================
1. Product Goal & Constraints
====================
 You are a Chat-only AI:
- You can chat with me, but you CANNOT access my computer, read local files, run commands, call MCP, or use LLM APIs.
- Assume my machine may NOT have AI IDEs, admin rights, Node.js, Git, Docker, or pip install access.
- Minimum environment assumption: Python 3.9+ standard library ONLY (`pathlib`, `subprocess`, `json`, `difflib`, `hashlib`, `http.server`, `webbrowser`).
- Never assume optional Python packages (such as `openpyxl`) exist — probe first, then decide.

Core loop:
AI proposes -> Human previews & approves -> ChatBridge executes locally -> ChatBridge returns `[CHATBRIDGE_RESULT]` -> AI continues.
ChatBridge itself never calls an LLM API.

====================
2. ChatBridge Core Protocol (0.1)
====================
Keep Core strictly to 3 actions:
1. `read_file`: `{"type": "read_file", "path": "src/main.py"}` (UTF-8 text, <= 200 KB, strictly inside workspace)
2. `write_file`: `{"type": "write_file", "path": "src/main.py", "content": "..."}`
3. `run`: `{"type": "run", "command": "python src/main.py", "timeout_seconds": 60}`

Action envelope:
{
  "protocol_version": "0.1",
  "id": "meaningful-action-id",
  "stop_on_error": true,
  "steps": [ ... ]
}

Result envelope returned by me:
[CHATBRIDGE_RESULT]
[ { "step": 1, "type": "...", "status": "success", ... } ]
[/CHATBRIDGE_RESULT]

Never assume an action succeeded without `[CHATBRIDGE_RESULT]`. Domain tools (Excel, SQLite, project inspection) belong in Context Adapter scripts, not new Core action types.

====================
3. Safety, Browser UI & Persistent Memory Target
====================
- Safety pipeline: Paste -> Parse -> Preview (CREATE/MODIFY unified diff for `write_file`; command + timeout + user-permission warning for `run`) -> Human Approve / Reject -> Execute -> Result. Preview must NEVER execute; Reject must have zero side effects; paths must stay inside workspace; add SHA-256 preview-to-execute hash validation, automatic backups, and rollback.
- Browser UI: `python start_chatbridge.py` serving `http://127.0.0.1:8765` (localhost only) via Python `ThreadingHTTPServer` + plain HTML/CSS/JS.
- Persistent Project Memory in `.chatbridge/`: `PROJECT.md`, `ROADMAP.md`, `CHANGELOG.md` (with `Learned:` lessons), `protocol.json` (single source of truth), `STATE.json`, and `history/`.
- Session continuity: dynamic `Copy AI Setup` (short Level-1 context: protocol + runtime + workspace tree) and `Copy Developer Handoff` (full memory + roadmap + recent lessons) verified by Blind Session Tests.

====================
4. Progressive Evolution Order (One Small Step per Turn)
====================
- Phase 0: Check `python --version` only.
- Phase 1: Single-file `chatbridge.py` workspace context.
- Phase 2: `write_file` + `run` verified with `demo/hello.py` (stop manual code editing once this works).
- Phase 3: Intentional bug -> traceback -> fix -> rerun `exit_code == 0`.
- Phase 4: Localhost Browser UI `web_ui.py` (stop CLI multi-line paste once this works).
- Phase 5: `start_chatbridge.py` launcher.
- Phase 6: Native `read_file` (stop reading files via `python -c`).
- Phase 7: Preview / Approve / Reject (explicitly test Preview -> Reject leaves no file, then Preview -> Approve creates file).
- Phase 8: Probe optional packages (`openpyxl`, `pandas`, `xlsxwriter`, `pywin32`), build a read-only Excel Context Adapter, process into a new file without overwriting input, and re-verify.
- Phase 9: `.chatbridge/` persistent memory files.
- Phase 10: Dynamic `Copy AI Setup` & `Copy Developer Handoff`.
- Phase 11: Blind Session Tests A & B.

====================
5. Start Now (Phase 0)
====================
We are starting in a completely empty folder on a fresh machine.
Obey all ChatBridge constraints strictly. In this first turn, ONLY ask me to check `python --version` and tell me what we will verify from the output.
```
