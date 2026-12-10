---
name: gas-code-perf-rust
description: Use for /gas-code-perf-rust. Use when Rust code is slower than expected and you want the Rust-specific checks: release profiles, Criterion benchmarks, flame graphs, avoiding clones and allocations, iterator and bounds-check behavior, and LTO or PGO.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Rust performance

## Setup

- Always benchmark `--release`. Add `debug = true` to `[profile.release]` (or a custom `profiling` profile) to get symbols for profilers.
- Benchmarks: Criterion or Divan in `benches/`. `std::hint::black_box` around inputs and outputs.
- Profilers: `cargo flamegraph`, `perf`, samply, Instruments on macOS. DHAT (via `dhat` crate) or heaptrack for allocations.

## Common wins

- **Clones and allocations.** Look for `.clone()`, `to_string()`, `to_vec()`, and `collect()` in hot paths. Borrow instead, use `&str` and slices, `Cow` for maybe-owned data, `with_capacity` for known sizes.
- **Iterators.** Iterator chains usually compile to tight loops and can remove bounds checks. Indexing in a loop may keep bounds checks; slicing the range first (`let s = &v[..n]`) often lets the compiler drop them. Check the assembly with `cargo asm` before using `get_unchecked`, which needs `unsafe` and a written safety argument.
- **Hashing.** The default `HashMap` uses SipHash for DoS resistance. For internal, trusted keys, faster hashers such as `ahash` or `rustc-hash` (FxHash) can help. Keep SipHash for untrusted input.
- **Dynamic dispatch.** `Box<dyn Trait>` in a hot loop blocks inlining. Generics or enums can be faster; measure because code size grows.
- **Small collections.** `SmallVec`, `ArrayVec`, or `tinyvec` avoid heap allocation for small sizes.
- **Parallelism.** `rayon` turns `iter()` into `par_iter()` for data parallel work (`gas-code-parallelism`).
- **Async.** Do not block the tokio runtime; `spawn_blocking` for CPU or blocking I/O (`gas-code-async-io`).

## Build settings

```toml
[profile.release]
lto = "thin"        # or "fat" for the last few percent
codegen-units = 1   # better optimization, slower builds
panic = "abort"     # only if you never need unwinding
```

Measure each setting. PGO via `cargo-pgo` can add more on branchy code (`gas-code-compiler-optimization`).

## Pitfalls

- Benchmarking debug builds, or `cargo run` without `--release`.
- `Mutex` around everything; restructure ownership or use channels (`gas-code-concurrency-primitives`).
- Unbuffered `println!` or file writes in loops; wrap stdout in `BufWriter` and lock it once.
- `unsafe` added for speed without a measured win and a Miri run (`gas-code-sanitizers`).

## Checklist

- [ ] Release build with symbols for profiling
- [ ] Criterion or Divan benchmark checked in
- [ ] Clones and allocations in the hot path removed or justified
- [ ] Any `unsafe` has a safety comment, a measured win, and a Miri or sanitizer run
- [ ] Profile settings measured one at a time

## Sources

- Nicholas Nethercote, The Rust Performance Book: https://nnethercote.github.io/perf-book/
- Criterion.rs: https://bheisler.github.io/criterion.rs/book/
- cargo profiles: https://doc.rust-lang.org/cargo/reference/profiles.html
- flamegraph-rs: https://github.com/flamegraph-rs/flamegraph
- cargo-show-asm: https://github.com/pacak/cargo-show-asm
