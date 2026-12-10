---
name: language-python
description: Python typing, stdlib-first design, asyncio/GIL-aware concurrency, and measured speedups. Use for Python programs.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Python

## Defaults

- Prefer stdlib and existing tooling (`uv`/`ruff`/`pytest` when present).
- Typing at boundaries (PEP 484); validate external input once at the edge.
- Algorithmic fix first; then vectorization/`numpy` or a compiled extension only when measured.
- Avoid importing heavy modules on cold-start paths.

## Load from catalog

```text
rg '"language": "python"' packs/domains/coding/catalog/practices.jsonl
```

Priority pillars: `complexity-algorithms`, `concurrency-parallelism`, `type-safety`, `tooling-build`, `resource-efficiency`.

## Hot path

1. Profile (`cProfile`/`py-spy`); name the metric.
2. Reduce Python-level loops over large data (vectorize or push work to C/Rust).
3. Reuse buffers; avoid per-iteration object churn.
4. Re-measure.

## Pair with

`coding-practices-catalog`, `language-optimization`, `stdlib-first`.
