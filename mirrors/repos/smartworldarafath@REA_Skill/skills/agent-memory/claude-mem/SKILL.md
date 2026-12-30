---
name: claude-mem
description: Persistent memory compression system for Claude Code and AI coding agents. Compresses conversation transcripts, knowledge graphs, and project context into compact memory snapshots that survive across sessions. Use when you want Claude Code to remember previous work, decisions, and context without re-loading full conversation history. Features transcript-based compression, multi-agent memory sharing, team cowork sessions, and cross-tool support (Cursor, Grok, Windsurf, OMP, Hermes, Pi, and more).
---

# Claude-Mem (v17.3.0)

Persistent memory compression and hybrid semantic search system built for Claude Code, Codex, Cursor, OpenCode, Antigravity CLI, T3 Code, OMP, Pi, DeepSeek Harness, and Grok Bot.

## What It Does

Claude-Mem runs a background observer alongside your coding agent that indexes session transcripts into SQLite + FTS5 + vector storage (Chroma), injecting compact session indexes at startup and exposing layered MCP retrieval tools so your agent only loads full observation details on demand:

- **Progressive 3-Layer Retrieval (`mem-search`):** Uses `search` (compact index with IDs) -> `timeline` (chronological context) -> `get_observations` (full details), plus code-aware `smart_search`, `smart_outline`, `smart_unfold`, and explicit `save_memory`.
- **My Work & `/viewer` Web UI:** Live request tracking, review queue, and session browser served from the local worker (`~/.claude-mem/`), with optional **TeamBrain** shared team attribution and `<private>` secret-redaction tags.
- **Media & Screenshot Capture:** Saves sanitized screenshots under `~/.claude-mem/media-v1/` (local-only unless Cloud Sync is explicitly enabled).
- **Multi-Tool Support:** Works with Claude Code, Codex, Cursor, OpenCode 1.3.4+/2, T3 Code, Antigravity CLI, OMP, Pi, DeepSeek Harness, and Grok Bot.

## Installation

```bash
npx claude-mem install
# Target a specific harness or browser/deferred flow:
npx claude-mem install --setup browser
npx claude-mem install --ide opencode|t3code|antigravity|omp|pi|grok-bot
# Skip account prompt (local/offline or CI):
npx claude-mem install --provider host
```

Or via the Claude Code plugin marketplace:
```bash
/plugin marketplace add thedotmack/claude-mem
/plugin install claude-mem
```

> **Note:** `npm install -g claude-mem` installs only the SDK library — always use `npx claude-mem install` or `/plugin install claude-mem` to wire hooks and the worker service.

## How It Works

1. **Compress:** At the end of a session, Claude-Mem analyzes the conversation transcript and extracts key decisions, code changes, and context
2. **Store:** Compressed memory is stored as structured YAML/JSON in your project's `.claude-mem/` directory
3. **Load:** On the next session start, memory is loaded and injected into Claude's context window
4. **Cowork:** Multiple agents can read and write to the shared memory store

## Commands

```
/mem compress          # Compress current session into memory
/mem load              # Load project memory at session start
/mem status            # Show what's in memory
/mem search <query>    # Search memory for specific information
/mem forget <topic>    # Remove memory entries
/mem cowork            # Enable multi-agent memory sharing
```

## Configuration

Memory is stored in `.claude-mem/` in your project root (add to `.gitignore` if private). Configure in `.claude-mem/config.json`:

```json
{
  "compression": "aggressive",
  "max_entries": 100,
  "include": ["decisions", "code_changes", "context"],
  "cowork": false
}
```

## Reference

- **Source:** [github.com/thedotmack/claude-mem](https://github.com/thedotmack/claude-mem)
- **License:** Apache 2.0
