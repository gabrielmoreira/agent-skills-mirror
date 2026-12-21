# AGENTS.md

agent-desktop is a tool that AI agents invoke, not an agent: a Rust CLI and C library that reads native
accessibility trees and returns JSON with ref-based element ids. It embeds no LLM and does not automate
web pages (use agent-browser).

Fix the root cause. Every fix must work through the platform's shared accessibility and lifecycle contracts
across applications, never an app-specific branch; `scripts/check-no-app-names.sh` and
`scripts/check_architecture.py` enforce the mechanical parts, and multi-app verification is still your job.

Run `bash scripts/verify.sh --help` for the gates. Tests and `docs/json-output.md` are the behavior contract.
