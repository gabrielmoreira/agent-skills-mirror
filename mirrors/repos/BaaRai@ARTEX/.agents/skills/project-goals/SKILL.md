---
name: project-goals
description: "Success metrics, priority order, and verification bars for ARTEX. Read when prioritizing changes, evaluating prompt or skill edits, or judging merge readiness."
---

# ARTEX Project Goals

How we measure engineering progress and decide what lands on `main`.

## Priority Order
1. **Correctness and safety**: zero data loss on migration/restore, strict task scope and egress enforcement, clean auth/session boundaries, and 100% green CI on `main`.
2. **Real testing effectiveness**: higher solve rate on benchmark suites, higher-confidence replayable PoC evidence, fewer false hook blocks in task activity logs, and faster convergence.
3. **Token and latency efficiency**: compact Turn-1 worker tool schemas (deferred built-ins enabled by default), high prompt cache reuse, and bounded planner trace reads.
4. **Operator and contributor clarity**: accurate skills and docs matching what `Dockerfile.worker` actually ships, with zero silent failures in isolated mode.

## Verification Bars
- **Merge gate**: all relevant CI jobs green, zero unresolved review threads, and regression tests covering every real defect fixed.
- **Evidence over speculation**: block changes only on concrete unit, integration, or live reproductions (PostgreSQL, Chromium, `-race`), not hypothetical style nits.
- **Prompt and skill edits**: justify changes against real observed failure telemetry or a before/after benchmark comparison; drop edits that deliver zero lift or regress token/latency budgets.
- **Pairwise integration**: keep batches small and verify clean integration on `main` when multiple PRs touch core packages (`agent/`, `intercept/`, `db/`, `sandbox/`).
