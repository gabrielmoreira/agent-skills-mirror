---
name: chatbridge
description: Local human-approved execution bridge and progressive dogfooding protocol for Chat-only AI in restricted environments (Python 3.9+ standard library only — no Node.js, Git, MCP, IDE extensions, admin rights, pip install, or LLM API keys). Use when helping a user run a safe coding-agent loop from plain web chat, launching or operating ChatBridge's localhost approval UI, generating ChatBridge JSON Actions (`read_file`, `write_file`, `run`), inspecting binary files like Excel workbooks via Context Adapters, or bootstrapping ChatBridge step-by-step from zero.
---

# ChatBridge Skill

Give **Chat-only AI** (plain web chat with no local filesystem, shell, MCP, IDE agent, or API keys) a safe, deterministic local development loop powered strictly by **Python 3.9+ standard library** and explicit human approval.

```text
Chat-only AI ──▶ JSON Action ──▶ Localhost Preview (diff / command) ──▶ Human Approve / Reject
     ▲                                                                         │
     └────────── Paste [CHATBRIDGE_RESULT] ◀── Local Execution + Backup ◀──────┘
```

## Core Philosophy

1. **AI proposes. Human approves. ChatBridge executes. ChatBridge returns evidence. AI continues.**
2. **ChatBridge never calls an LLM API.** The user's existing web chat *is* the brain; ChatBridge is the local deterministic sandbox and approval gate.
3. **Evidence-only truth**: Never assume a file exists, a package is installed, or a step succeeded until the user returns a `[CHATBRIDGE_RESULT]` block.
4. **Minimal Core, Pluggable Context Adapters**: Keep the core protocol fixed at three actions (`read_file`, `write_file`, `run`). Handle domain formats (Excel `.xlsx`, SQLite, CSV) via read-only Context Adapter scripts invoked through `run` after probing installed packages.

---

## Two Ways to Use This Skill

Resolve `{SKILL_DIR}` to the directory containing this `SKILL.md`.

### Mode A: Ready-to-Run Local Approval Bridge (Python 3.9+ Available)

When the user already has this repository (or wants an immediate localhost approval console for a Chat-only AI session):

1. **Verify Python & probe optional packages (read-only)**:
   ```bash
   python "{SKILL_DIR}/scripts/inspect_env.py"
   ```
2. **Launch the localhost Browser UI** (`http://127.0.0.1:8765`, bound strictly to `127.0.0.1`):
   ```bash
   python "{SKILL_DIR}/start_chatbridge.py" --workspace /path/to/target/project
   ```
3. **Start or resume any Chat-only AI session**:
   - Click **Copy AI Setup** in the Browser UI (or run `python "{SKILL_DIR}/chatbridge.py" --workspace /path/to/target/project ai-setup`) and paste it into the web chat for normal project tasks.
   - Click **Copy Developer Handoff** (or `handoff` subcommand) when opening a fresh web chat session to continue developing ChatBridge itself.

### Mode B: Step-by-Step Dogfooding Bootstrap from Zero (Air-Gapped / Empty Machine)

When the user is on a locked-down machine starting from an **empty directory** (no Git, no clone, only Python + a web chat window) or explicitly asks to build ChatBridge from scratch:

1. Direct the user to paste [prompts/bootstrap-from-zero.md](prompts/bootstrap-from-zero.md) into their Chat-only AI, **or** act as that Chat-only AI yourself following the 12-phase evolution path in [references/dogfooding-phases.md](references/dogfooding-phases.md).
2. **Never dump the entire multi-file project in one message.** Advance one small, verifiable phase per turn:
   - Start by asking only for `python --version`.
   - Once `write_file` and `run` work (Phase 2), stop asking the user to hand-edit files — let ChatBridge modify and test itself.
   - Once `web_ui.py` works (Phase 4), stop pasting multi-line JSON into terminal stdin.

---

## Protocol `0.1` Quick Reference

Full validation rules, security invariants, and sensitive-file policies live in [references/protocol-and-safety.md](references/protocol-and-safety.md) and machine-readable [.chatbridge/protocol.json](.chatbridge/protocol.json).

### Action Envelope (AI → ChatBridge)

Output **exactly one** JSON block per turn:

```json
{
  "protocol_version": "0.1",
  "id": "inspect-and-run-tests",
  "stop_on_error": true,
  "steps": [
    {
      "type": "read_file",
      "path": "src/app.py"
    },
    {
      "type": "write_file",
      "path": "src/app.py",
      "content": "def add(a: int, b: int) -> int:\n    return a + b\n"
    },
    {
      "type": "run",
      "command": "python -m unittest discover -s tests -v",
      "timeout_seconds": 60
    }
  ]
}
```

### Result Envelope (ChatBridge → AI)

```text
[CHATBRIDGE_RESULT]
[
  {
    "step": 1,
    "type": "read_file",
    "path": "src/app.py",
    "status": "success",
    "size_bytes": 48,
    "content": "..."
  }
]
[/CHATBRIDGE_RESULT]
```

---

## Hard Rules When Acting as a ChatBridge AI

1. **Never fabricate local state**: Do not guess file contents, directory layout, OS tools, or `pip` packages. Use `read_file` for UTF-8 files (never `python -c "Path(...).read_text()"`) and `scripts/inspect_env.py` via `run` to check packages.
2. **Preview before Execute**: Every side-effecting step goes through `Paste -> Parse -> Preview -> Human Approve / Reject -> Execute -> Result`. Reject must leave zero workspace changes.
3. **Respect workspace & sensitive-file boundaries**: All `path` values must be relative to the workspace root. Never target `.env*`, private keys (`*.pem`, `*.key`, `id_rsa*`), `*secret*`, `*credentials*`, or `env_config.yaml`.
4. **Never overwrite user input data files**: When processing Excel/CSV/SQLite inputs (e.g. via `scripts/inspect_excel.py`), write cleaned outputs to a new filename and re-run the inspector to verify the generated file.
5. **Two-level context discipline**: Keep initial bootstrap concise (Level 1: protocol + runtime + shallow workspace tree). Fetch individual file contents on demand (Level 2) via `read_file`.
