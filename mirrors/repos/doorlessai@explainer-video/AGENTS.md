# Explainer Video (`doorlessai/explainer-video`) — Agent Guide

Welcome! This repository is an open-source (MIT) pure-code motion graphics & YouTube explainer video studio for AI coding agents (**Google Antigravity**, **Claude Code**, **OpenAI Codex**, **Cursor**, and **Gemini CLI**).

## Key Entry Points
- **Main Skill Workflow**: [`skills/explainer-video/SKILL.md`](skills/explainer-video/SKILL.md)
- **Director & Retention Playbook**: [`skills/explainer-video/references/director-playbook.md`](skills/explainer-video/references/director-playbook.md)
- **Engine & CLI Architecture**: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **100+ YouTube 3D & Animation Styles and Developer Launches** (133 templates): [`styles/INDEX.md`](styles/INDEX.md)
- **Antigravity Interactive Studio MCP Server**: [`core/mcp/server.mjs`](core/mcp/server.mjs)

## Golden Guardrails
1. **Deterministic Frame Function**: Scene visuals must depend strictly on `t` (seconds). Never use `Math.random()` or wall-clock `Date.now()`.
2. **Dual-Aspect Native**: Every scene must adapt cleanly to `16:9` (`1920×1080`) and `9:16` (`1080×1920`) using `st.isPortrait` and `st.safe`.
3. **Mandatory QA**: Always run `node core/render/readcheck.mjs <style-or-html> --aspect both` and `npm test` after modifying core runtime or style demos.
