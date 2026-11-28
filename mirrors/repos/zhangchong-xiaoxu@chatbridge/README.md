# ChatBridge · Give Chat-Only AI a Safe Local Coding-Agent Loop

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Python 3.9+](https://img.shields.io/badge/Python-3.9%2B%20stdlib%20only-3776AB.svg)](chatbridge.py)

**ChatBridge** turns any plain web Chat AI (ChatGPT, Claude Web, DeepSeek, M365 Copilot Chat, internal enterprise chat portals) into a human-approved local coding and data-processing loop — **using only the Python 3.9+ standard library**.

- **Zero external runtime dependencies**: No Node.js, no Git, no Docker, no `pip install`, no MCP server, no IDE extension, no admin rights.
- **Zero LLM API keys**: ChatBridge **never** calls an LLM API. Your existing browser chat stays the brain; ChatBridge is the local deterministic sandbox, diff reviewer, and evidence formatter.
- **Human-in-the-loop by construction**: `AI proposes -> Human previews unified diff / command on 127.0.0.1 -> Human Approves or Rejects -> ChatBridge executes with backup -> Human copies [CHATBRIDGE_RESULT] back to AI`.

```text
┌────────────────────┐   1. Copy JSON Action    ┌──────────────────────────────────────────┐
│   Chat-Only AI     │ ───────────────────────▶ │  ChatBridge Local Console (127.0.0.1)    │
│ (Any Web Browser)  │                          │  • Unified diff preview (CREATE/MODIFY)  │
│                    │                          │  • Shell command & timeout warning       │
│  No local access   │ ◀─────────────────────── │  • SHA-256 hash lock + auto file backup  │
│  No API key needed │  2. Paste [RESULT] back  │  • Copy AI Setup / Developer Handoff     │
└────────────────────┘                          └──────────────────────────────────────────┘
```

---

## Why ChatBridge Exists

In many corporate laptops, air-gapped labs, classrooms, or personal machines, you have **a browser with an AI chat window** and **a basic Python installation**, but you **cannot**:
- install Cursor / Claude Code / VS Code extensions or grant third-party agents full disk access,
- procure paid LLM API keys,
- run `npm install` or `pip install` behind strict firewalls, or
- paste 500-line files back and forth manually without breaking indentation or losing session context when a chat gets too long.

ChatBridge solves both **execution friction** and **cross-session amnesia** in ~1,000 lines of auditable Python standard library code.

---

## Quick Start (30 Seconds)

### Option 1: Launch the Local Approval Console Directly

Requires **Python 3.9+** (zero packages to install):

```bash
python start_chatbridge.py --workspace /path/to/your/project
```

This opens **`http://127.0.0.1:8765`** (bound strictly to localhost):

1. Click **`Copy AI Setup`** in the top bar and paste it into any new web AI chat window.
2. Ask the AI to analyze or build something in your workspace. It will reply with a structured JSON Action (`read_file`, `write_file`, `run`).
3. Paste the AI's reply into ChatBridge → click **`Preview Action`** → inspect the unified diff and commands → click **`Approve & Execute`** (or **`Reject`** for zero side effects).
4. Click **`Copy Result for AI`** and paste the `[CHATBRIDGE_RESULT]` block back into your chat.

### Option 2: Install as an Agent Skill (Copilot / Claude Code / Cursor / Codex / DSH)

```bash
npx skills add zhangchong-xiaoxu/chatbridge
```

Or clone directly into your workspace/user skills folder:

```bash
git clone https://github.com/zhangchong-xiaoxu/chatbridge .github/skills/chatbridge
```

### Option 3: Zero-File Bootstrap from Plain Web Chat (No Git, Empty Folder)

On a machine where you cannot even download a repository, open [`prompts/bootstrap-from-zero.md`](prompts/bootstrap-from-zero.md), paste that single prompt into your web AI chat, and build ChatBridge step-by-step from `python --version` via real dogfooding.

---

## Core Design

### 1. Minimal 3-Action Protocol (`protocol.json` v0.1)

Core stays intentionally tiny so chat models never hallucinate complex tool schemas:

| Action | Purpose | Built-in Guardrails |
|---|---|---|
| `read_file` | Read UTF-8 text inside workspace | Workspace path containment, 200 KB cap, sensitive-file blocklist |
| `write_file` | Create or update UTF-8 file | `CREATE`/`MODIFY` unified diff preview, automatic pre-write backup, one-click rollback |
| `run` | Run an approved local command | Explicit user-permission banner, configurable timeout (default 60s), `exit_code`/`stdout`/`stderr` capture |

### 2. Safety Invariants

- **Preview never executes**: Parsing and diffing are strictly read-only.
- **SHA-256 Preview-to-Execute Lock**: Editing a single character in the textarea after clicking `Preview` invalidates approval until re-previewed.
- **Workspace Containment & Sensitive-File Policy**: Rejects absolute paths, `..` path traversal, `.env*`, SSH/TLS keys (`*.pem`, `*.key`, `id_rsa*`), `*secret*`, `*credentials*`, and `env_config.yaml`.
- **Automatic Backups & Rollback**: Every `write_file` batch snapshots original files (and tracks newly created files) under `.chatbridge/backups/`, reversible in one click or via `python chatbridge.py rollback`.

### 3. Context Adapters (Keep Binary Formats Out of Core)

Instead of bloating the core protocol for every file format, ChatBridge ships read-only **Context Adapters** in [`scripts/`](scripts/):

- **`scripts/inspect_env.py`**: Probes Python version, CLI binaries, and optional packages (`openpyxl`, `pandas`, `xlsxwriter`, `pywin32`, etc.) without assuming anything is installed.
- **`scripts/inspect_excel.py`**: Converts binary `.xlsx` workbooks into bounded JSON context (sheets, dimensions, headers, sample rows, null counts, categorical value counts, formulas, merged cells, hidden sheets, freeze panes, auto-filters). Uses `openpyxl` when available and **automatically falls back to Python's built-in `zipfile` + `xml.etree.ElementTree`** when `openpyxl` is not installed.

### 4. Session Continuity (`Copy AI Setup` & `Copy Developer Handoff`)

Web chat windows eventually hit context limits. ChatBridge dynamically generates two handoff prompts from `.chatbridge/` (`PROJECT.md`, `ROADMAP.md`, `CHANGELOG.md`, `protocol.json`, `STATE.json`) + live runtime + shallow workspace tree:

- **`Copy AI Setup`** (Level 1 minimal context): Short prompt teaching a fresh chat session the protocol, interaction rules, and current workspace tree — without dumping internal changelogs.
- **`Copy Developer Handoff`**: Full project memory, roadmap, and `Learned` pitfalls so a brand-new chat session can continue developing ChatBridge itself without repeating discarded designs.

---

## CLI Usage

Everything in the Browser UI is also available from the terminal:

```bash
# Generate dynamic AI Setup or Developer Handoff prompt
python chatbridge.py --workspace . ai-setup
python chatbridge.py --workspace . handoff

# Preview an Action JSON without executing
python chatbridge.py --workspace . preview examples/hello-action.json

# Interactive terminal review & execution (or non-interactive with --approve-hash)
python chatbridge.py --workspace . apply examples/hello-action.json

# View local execution history or roll back the latest write batch
python chatbridge.py --workspace . history
python chatbridge.py --workspace . rollback
```

---

## Repository Layout

```text
chatbridge/
├── SKILL.md                          # Agent Skill definition (Mode A runtime + Mode B dogfooding)
├── chatbridge.py                     # Pure-stdlib core engine, validator, backup/rollback & CLI
├── web_ui.py                         # Localhost ThreadingHTTPServer + zero-dependency Browser UI
├── start_chatbridge.py               # Stable localhost launcher (http://127.0.0.1:8765)
├── .chatbridge/                      # Persistent Project Memory & protocol source of truth
│   ├── protocol.json
│   ├── STATE.json
│   ├── PROJECT.md
│   ├── ROADMAP.md
│   └── CHANGELOG.md
├── prompts/
│   └── bootstrap-from-zero.md        # Copy-paste prompt to dogfood ChatBridge from an empty folder
├── references/
│   ├── protocol-and-safety.md        # Protocol 0.1 schema & security invariants
│   └── dogfooding-phases.md          # Phase 0–11 evolution path & Blind Session Tests A/B
├── scripts/
│   ├── inspect_env.py                # Read-only runtime & optional package probe
│   └── inspect_excel.py              # Read-only .xlsx Context Adapter (openpyxl + stdlib XML fallback)
├── examples/
│   └── hello-action.json             # Sample ChatBridge 0.1 Action
└── tests/
    └── test_chatbridge.py            # Deterministic stdlib unittest suite
```

---

## Verification

Runs in under 2 seconds with Python's built-in `unittest` — zero third-party packages required:

```bash
python -B -m unittest discover -s tests -v
```

---

## License

[MIT License](LICENSE) © 2026 Zhang Chong.
