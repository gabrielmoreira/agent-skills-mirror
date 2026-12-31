---
name: empirical-research
description: "Empirical workflow for evaluating new proposals, research ideas, or bug reports against ARTEX before writing code."
---

# ARTEX Empirical Research

Verify every new idea, bug report, or external technique empirically before changing code or prompts.

1. **Check primary sources in the codebase first**: inspect `agent/`, `wire/`, `intercept/`, `Dockerfile`, `Dockerfile.worker`, and `skills/` to confirm what `main` already implements and where the actual gap lives.
2. **Ground in real evidence**: for latency, token usage, false blocks, or loop failures, inspect recorded task telemetry (`llm_usage`, `activity`, `exploration_nodes`, `server_logs`) or build a minimal reproducing test before designing a fix.
3. **Test proposals against design principles**:
   - Does it increase Turn-1 worker schema bytes? Defer it or cut it.
   - Does it require out-of-scope internet access from an isolated worker? Design it panel-side behind explicit operator opt-in.
   - Does it require heavy third-party dependencies in `Dockerfile.worker`? Prefer a bounded native Go implementation in `wire/` or `agent/`.
   - Does it cross authorized-testing boundaries (anti-bot or CAPTCHA bypass)? Reject it.
4. **Ship the smallest falsifiable slice**: include a deterministic test that fails before the change and passes after. If before/after evaluation shows zero lift or a regression, revert cleanly.
