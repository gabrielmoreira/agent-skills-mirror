# AGENTS.md

Repository entry map for coding agents. Full skill instructions live in [SKILL.md](SKILL.md); human overview lives in [README.md](README.md); cross-session status and navigation live in [docs/PROGRESS.md](docs/PROGRESS.md) and [docs/README.md](docs/README.md).

## Hard Guardrails

1. **Pure Python 3.9+ standard library only**: Never add required third-party runtime dependencies (`pip`, `npm`, etc.) to `chatbridge.py`, `web_ui.py`, or `start_chatbridge.py`. Optional packages may only be imported dynamically inside `scripts/` Context Adapters after probing availability.
2. **Localhost-only UI & zero LLM API calls**: `web_ui.py` must refuse binding to non-loopback interfaces (`0.0.0.0` is forbidden). ChatBridge never calls external LLM APIs.
3. **Preview never executes**: `preview()` must remain strictly side-effect-free, and `approve_and_execute()` must verify the canonical SHA-256 `preview_hash` and workspace/sensitive-file boundaries.
4. **Protocol single source of truth**: Keep [.chatbridge/protocol.json](.chatbridge/protocol.json), `chatbridge.py`, and [references/protocol-and-safety.md](references/protocol-and-safety.md) synchronized.

## Deterministic Verification

```bash
python -B -m unittest discover -s tests -v
python -B scripts/inspect_env.py
```
