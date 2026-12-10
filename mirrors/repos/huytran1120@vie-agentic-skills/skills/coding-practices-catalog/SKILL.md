---
name: coding-practices-catalog
description: Route into the 1,500 coding best-practice catalog by language and pillar. Use for optimized code design, idioms, hot paths, and antipatterns across languages.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Coding practices catalog

Canonical store: `packs/domains/coding/catalog/practices.jsonl` (BP-0001 … BP-1500).

Do **not** install every practice as its own skill. Query the catalog.

## Workflow

1. Identify **language** (`rust`, `python`, `go`, … or `universal`).
2. Identify **pillar** (see below).
3. Pull matching lines from `practices.jsonl`.
4. Apply in order: `foundation` → `idiom` → (only if measured) `hotpath`. Refuse `antipattern`.
5. For algorithm class, also open `packs/domains/algorithms/ENGAGE.md`.
6. For verify-before-done, pair `coding-verify-loop` / canonical testing skills.

## Pillars

| Pillar | Use when |
|---|---|
| `complexity-algorithms` | Big-O, algorithm choice |
| `memory-lifetime` | Allocs, ownership, GC, leaks |
| `concurrency-parallelism` | Races, async, locks, backpressure |
| `io-networking` | Batching, timeouts, syscalls |
| `api-contracts` | Boundaries, versioning, codecs |
| `type-safety` | Types, nullability, parse-don't-validate |
| `error-handling` | Result/errors, retries, panic policy |
| `testing-verification` | Tests, fuzz, benches |
| `observability` | Metrics, traces, log cardinality |
| `security-hardening` | Injection, secrets, crypto, authz |
| `data-structures` | Containers, locality, SoA/AoS |
| `architecture-design` | Coupling, patterns with cost |
| `tooling-build` | Lint, format, lockfiles, deps |
| `refactoring-evolution` | Safe change, strangler |
| `resource-efficiency` | Latency/RSS/energy/cold-start budgets |

## Query recipes

```bash
# Language slice
rg '"language": "rust"' packs/domains/coding/catalog/practices.jsonl

# Pillar slice
rg '"pillar": "concurrency-parallelism"' packs/domains/coding/catalog/practices.jsonl

# Antipatterns to refuse
rg '"level": "antipattern"' packs/domains/coding/catalog/practices.jsonl

# Hot path only after a metric exists
rg '"level": "hotpath"' packs/domains/coding/catalog/practices.jsonl
```

PowerShell:

```powershell
rg '"language": "python"' packs/domains/coding/catalog/practices.jsonl
```

## Entry shape

Each line is JSON: `id`, `title`, `pillar`, `language`, `level`, `priority`, `principle`, `do`, `dont`, `measure`, `tags`.

A practice without applying its `measure` is incomplete.

## Related skills

- `language-optimization` — measure → locate → algorithm → tactics → re-measure
- `stdlib-first` — dependency restraint
- `language-*` — language hub pointing into this catalog
- `coding-loop-speed` / `coding-verify-loop` — agent coding loop
