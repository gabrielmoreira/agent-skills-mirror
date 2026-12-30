# CLAUDE.md

This repo is a catalog plus prompts, not an app. When the user asks you to set up a trading desk, follow [AGENTS.md](AGENTS.md) step by step.

When you edit the repo itself:

- Data lives in `data/*.json`. Generated pages (README.md, `tools/`, `grok-bots/`, `prompts/README.md`, `levels/README.md`, `graveyard.md`) are built by `python scripts/build.py`. Edit the data or `README.template.md`, never the generated file.
- Run `python -m pytest -q` before you commit. It validates the data against `data/schema/`, checks for duplicates, and fails if the README numbers drift from the data.
- No long dashes in any text. No promised returns.
- The Claude Code skill for running a desk is in `skills/trading-desk/SKILL.md`.
