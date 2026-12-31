---
name: design-principles
description: "Durable engineering principles, invariants, and tradeoffs for ARTEX. Read before designing features, reviewing pull requests, editing agent prompts or skills, or changing sandbox boundaries."
---

# ARTEX Design Principles

Keep this file short and durable. Mechanical rules live in code, types, and CI tests.

1. **Proof over prose**: confirmed findings require deterministic replayable evidence or captured traffic. Never treat heuristic status codes (such as 429, 503, or bot checkpoints) as confirmed findings or bypasses.
2. **Protect Turn-1 worker schema size**: keep the worker's always-visible toolset minimal. Specialized built-in tools must be registered in `intercept.DeferrableBuiltin` (loaded on demand via `SearchExtraTools` / `ExecuteExtraTool`) rather than sent on every turn. Enforce limits in `agent/deferred_builtin_test.go` and `agent/tool_schema_size_test.go`.
3. **No speculative guardrails**: do not add intercept rules, hooks, or prompt restrictions without a concrete failure reproduction (recorded task telemetry, failing test, or live trace). Remove rules and prompt instructions that show zero measured lift.
4. **Preserve sandbox isolation**: `Dockerfile.worker` stays minimal, non-root (`uid 10001`), read-only rootfs, and egress-locked to approved task scope. External internet lookups and passive intelligence belong panel-side behind explicit operator opt-in; do not embed heavy panel toolsets (`bbot`, `nuclei`, Node/Chromium) in the worker image.
5. **Authorized-testing boundary**: do not add CAPTCHA, Turnstile, or anti-bot challenge solvers or stealth evasion. Detect bot checkpoints, stop retries, and hand off to the Shared Browser for operator takeover.
6. **Shift left into code**: when a defect class repeats (schema bloat, Dockerfile/skill drift, concurrency races, input validation), turn it into a deterministic test instead of adding prose instructions.
7. **Repository hygiene**: keep feature and fix PRs focused, never edit `CHANGELOG.md` outside release preparation, and avoid force-pushing already-reviewed PR branches.
