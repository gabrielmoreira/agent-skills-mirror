---
name: language-rust
description: Rust idioms, ownership, zero-cost abstractions, and measured hot paths. Use for Rust programs.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Rust

## Defaults

- Stdlib + iterators first; justify every crate (`stdlib-first`).
- Ownership/borrowing over `Rc`/`RefCell`/`Mutex` until shared mutation is proven necessary.
- `clippy` + `rustfmt` in CI; `cargo test` / `cargo bench` as verify loop.
- Errors: `thiserror` in libraries, context-rich errors at app edges; avoid `.unwrap()` on untrusted input.

## Load from catalog

```text
rg '"language": "rust"' packs/domains/coding/catalog/practices.jsonl
```

Priority pillars: `memory-lifetime`, `concurrency-parallelism`, `type-safety`, `error-handling`, `resource-efficiency`.

## Hot path

1. Measure with `criterion` / profiler.
2. Prefer contiguous data, iterators that LLVM can optimize, avoid alloc in loops.
3. `Rayon` only after sequential algorithm is right.
4. Re-measure.

## Pair with

`coding-practices-catalog`, `language-optimization`, `packs/domains/algorithms/ENGAGE.md`.
