# Solo-Developer SDD Framework & Agentic Infrastructure Specification

> **Deterministic, daemonless, zero-idle-overhead software engineering infrastructure engineered for single-developer autonomy.**
> 
> This architecture integrates hermetic command contracts, static test attribution, mechanical graph scope enforcement, and ephemeral subagent execution. Programming-language agnostic: tools and recipes are expressed as patterns, with concrete tool choices left to the host language ecosystem.

---

## 1. Architectural Philosophy & Design Principles

Modern AI coding agents frequently fail not from a lack of reasoning capacity, but from **environmental non-determinism, context rot, and unverified mock assertions**. This framework is governed by five non-negotiable operational principles:

1. **Zero Persistent Daemons (Zero Idle Resource Overhead):** No external database servers, no Docker containers, and no background vector workers. Every tool runs either as an in-process library, a compiled CLI binary, or an ephemeral script that terminates immediately upon execution, leaving the host memory budget free for runtimes, compilation, and inference.

2. **Deterministic Mechanical Gates Over LLM Self-Assessment:** Models must never be asked to evaluate their own code without external verification. Success and failure are governed strictly by shell exit codes (`Exit 0` vs `Exit != 0`), compiler passes (typecheck, collect-only), mutation testing oracles, and graph-reachability queries in the local graph engine.

3. **Decoupled State and Work Slices:** Task definitions (`SPEC.md`) are decoupled from machine runner state (`.omp/run_state.json`) and atomic units of work (`.omp/work_ledger.json`). Increments are the atomic vocabulary of work; the generic term "task" is avoided where it collides with native subagent primitives.

4. **Context Isolation via Ephemeral Subagents:** The parent coordinator maintains a clean context window and delegates individual engineering increments to fresh, disposable subagent contexts. When an increment passes its gates, the subagent terminates, permanently eliminating context rot.

5. **Radical Minimization of Code and Words:** `ponytail` enforces code minimization (YAGNI → reuse → standard library → minimum syntax), while `caveman` enforces terse, dense agent communication, eliminating conversational token bloat and stream latency.

---

## 2. Infrastructure Plane Breakdown

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ 1. SUBSTRATE PLANE (Hermetic, Zero-Daemon, In-Process)                     │
│    • Toolchain manager: hermetic environment control (e.g. mise, asdf, direnv)│
│    • Command contract: universal recipe runner (e.g. just, make, taskfile)   │
│    • Language runtime & resolver: ephemeral dependency execution (e.g. uv,   │
│      npm, cargo, go)                                                        │
└──────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 2. TEST PLANE                                                              │
│    • Test runner: native unit test execution (pytest, vitest, jest, etc.)   │
│    • Static Validity Gates: collect-only / typecheck-noEmit before Red      │
│    • Leak prevention: sanitizer strips assertion diffs to stop mock overfit │
│    • Mutation oracles: mutmut, stryker, or equivalent per language          │
└──────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 3. SCOPE PLANE (Graph Topology & Mechanical Scope Enforcement)             │
│    • Graph engine: local embedded Cypher graph (e.g. LadybugDB / lbug)      │
│    • AST ingestion: Tree-sitter skeleton ingestion into project graph       │
│    • Boundary gate: deterministic diff-scope verification (ladybug-gate)    │
└──────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 4. DESIGN PLANE (Specification & Design System)                            │
│    • EGM (Elephant-Goldfish): 7-lens adversarial critique to convergence    │
│    • Skills: egm-brainstorm, egm-review-loop, egm-drift-report, egm-resolve│
│    • archify: Interactive HTML architecture, sequence & system diagrams     │
│    • hallmark: UI design tokens, anti-slop rules, visual linting            │
└──────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 5. WORKSPACE PLANE (Workspace Isolation & Subagent Execution Engine)       │
│    • Git worktrees: ephemeral branch isolation per increment                │
│    • Subagent primitives: native agent() / workpool() execution             │
│    • HUD observability: passive execution monitoring (e.g. Orca)            │
│    • ponytail: Code minimization; caveman: terse communication             │
└──────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│ 6. STATE PLANE (Durable State & Work Tracking, Decoupled & Context-Safe)   │
│    • .omp/run_state.json: Machine runner status (ACTIVE, BLOCKED, IDLE)     │
│    • .omp/work_ledger.json: Engineering increments (allowlists, gates)      │
└──────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Plane 1: Substrate Plane

### 3.1 Toolchain Manager

A hermetic toolchain manager enforces environment consistency across host shells and subagent child processes without container virtualization.

- **Location:** Repository root configuration (e.g. `.mise.toml`, `.tool-versions`, `direnv`).
- **Behavior:** Automatically injects the active language virtualenv and local binary directories into `$PATH`, eliminating subagent failures caused by unactivated environments.
- **Language-agnostic configuration shape:**

    ```toml
    [tools]
    language = "<version>"   # e.g. python, node, go, rust
    contract-runner = "latest"  # e.g. just
    resolver = "latest"         # e.g. uv, npm, cargo

    [env]
    NON_INTERACTIVE = "1"
    PATH = ["<config_root>/.bin", "$PATH"]
    ```

### 3.2 Command Contract: Recipe Runner

A universal recipe runner executes deterministic, version-pinned commands. This repo uses `just` as the contract runner; recipes are defined in `justfile`.

- **Location:** `justfile` at repo root.
- **Behavior:** `just` runs recipes from the repo root, resolving relative paths and environment vars from `.mise.toml`.
- **Standard recipes for this substrate:**

    | Recipe | Purpose |
    |--------|---------|
    | `setup` | Installs `lbug`, deploys skills to `~/.omp/agent/skills/`, patches `config.yml` |
    | `check` | Runs `uvx ruff check` (lint) |
    | `fix` | Runs `uvx ruff check --fix` / `uvx ruff format` |
    | `gate` | Full verification: `check` → `test-collect` → `graph-scope-check` |
    | `graph-init` | Initialize Ladybug graph for this project |
    | `graph-query` | Run raw Cypher query against project graph |
    | `test-collect` | Collect pytest tests from a path |
    | `graph-scope-check` | Run scope verification against project graph |
    | `config-patch` | Merge default config into `~/.omp/agent/config.yml` |

### 3.3 Language Runtime & Resolver

- **Python:** `mise` pins `python = "3.12"`; `uv` resolves dependencies and manages the virtual environment.
- **Bash/CLI:** `just` latest; scripts in `scripts/` are executable and shebang-correct.

---

## 4. Repo Layout

```
metacontext/
├── .mise.toml          # Substrate versions (python, uv, just)
├── justfile            # Command contract (setup, check, gate, graph-*)
├── AGENTS.md           # Global agent instructions (caveman + ponytail)
├── README.md           # This specification
├── scripts/
│   ├── deploy-skills.sh       # Repo → ~/.omp/agent/skills/
│   └── patch-config.py        # Default config merge (merge, not overwrite)
├── skills/             # Source-of-truth skills (deployed to ~/.omp)
├── agents/             # Agent definitions
├── templates/          # Milestone/spec artifact templates
└── docs/               # Architecture & design docs
```

---

## 5. Key Design Decisions

### Repo is Source of Truth

The old `gitcopyscript` copied *from* `~/.omp/agent` *to* the repo (backup direction). `metacontext` reverses this: the repo deploys *to* `~/.omp/agent`. On fresh pull, skills and config come from git.

### Runtime State Separation

`~/.omp/agent/` contains SQLite dbs, `blobs/`, `sessions/` — ephemeral runtime state. Nothing from that directory is tracked in git. The repo only carries source code, skills, and substrate.

### Config Merge, Not Overwrite

`patch-config.py` merges defaults into existing `config.yml` without destroying user customizations.

### LadybugDB / lbug Integration

`lbug v19.4.0` is the graph plane tool. It is expected at `/usr/local/bin/lbug` or installed via the `just install-lbug` recipe. Graph plane ops are via `just graph-init` and `just graph-query`.

---

## 6. Roadmap

- [x] Substrate plane: `.mise.toml` + `justfile`
- [x] Skills deployment script
- [x] Config patcher
- [ ] Ladybug graph integration (`lbug`)
- [ ] `lbug` install recipe in `justfile`
- [ ] State plane: `run_state.json` / `work_ledger.json` (manual for now)

---

## 7. Bootstrap on Any Machine

```bash
git clone https://github.com/bparlan/metacontext.git
cd metacontext
mise install
just setup
```

This will:
1. Install the hermetic toolchain (Python 3.12, UV, Just)
2. Deploy essential skills to `~/.omp/agent/skills/`
3. Merge default configuration into `~/.omp/agent/config.yml`

## License

Copyright (C) 2026 Barış Parlan. Licensed under the [GNU Affero General Public License v3.0](LICENSE).

You can use, study, change and share this code, also commercially. If you share a changed version, or let people use one over a network, you must offer them its source code under the same license.

Contributions are welcome and are accepted under the same license.
