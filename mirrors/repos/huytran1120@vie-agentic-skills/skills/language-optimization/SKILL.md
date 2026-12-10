---
name: language-optimization
description: Speed up language hot paths: complexity, allocation, I/O, concurrency. Use when code is correct but slow.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---
## Method

1. **Measure.** Name the metric (latency p95, throughput, allocs, CPU). Prefer a benchmark or profiler over gut feel.
2. **Locate.** Find the hot function or query. Do not rewrite cold code.
3. **Choose the algorithm** (`packs/domains/algorithms/ENGAGE.md`) before micro-tuning syntax.
4. **Then language tactics:**

| Concern | Prefer |
|---|---|
| CPU loop | Contiguous data, fewer branches, avoid work in the inner loop |
| Allocations | Reuse buffers; reserve capacity; avoid per-iteration heap |
| I/O | Batch, async/pipeline, or mmap when the language supports it |
| Concurrency | Share-nothing or clear ownership; avoid locks in the hot path |
| SQL | Indexes matching predicates; avoid N+1; project needed columns |

5. **Re-measure.** Keep the change only if the metric moves enough to matter.

## Pair with

One `language-*` skill in this domain, or one Claude-templates `*-pro` skill for deep idioms.

For the full measure-first method and deeper tactics, open `/gas-code-perf-loop` (`packs/domains/coding/perf/ENGAGE.md`) and the runtime skill in `packs/domains/coding/perf-lang/ENGAGE.md`.
