---
name: gas-code-perf-cpp
description: Use for /gas-code-perf-cpp. Use when C++ code needs to be faster and you want the C++-specific checklist: build flags, containers and layout, moves and copies, allocation, inlining, and verified correctness with sanitizers.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# C++ performance

## Setup

- Release with symbols: `-O2 -g` (or `-O3`), `-fno-omit-frame-pointer` for clean `perf` stacks.
- Benchmarks: Google Benchmark or nanobench. `benchmark::DoNotOptimize` on results.
- Profilers: `perf`, VTune, uProf, Tracy for frame-based apps, heaptrack for allocations.

## Common wins

- **Containers.** `std::vector` by default. `reserve` when the size is known. Avoid `std::list` and `std::map` in hot code unless you need their guarantees; flat maps (sorted vectors, `boost::container::flat_map`, `absl::flat_hash_map`) are usually faster for lookups.
- **Copies.** Pass large objects by `const&` or by value plus `std::move` when the callee keeps them. Return by value (copy elision is guaranteed for prvalues since C++17). Watch for accidental copies in range-for (`for (auto x : big)` should be `const auto&`).
- **Strings.** `std::string_view` for read-only parameters. Avoid building strings in hot loops. Small-string optimization helps short strings only.
- **Allocation.** Pool or arena allocators via `std::pmr` for many short-lived objects (`gas-code-allocation-reduction`).
- **Virtual calls.** Fine in most code. In tight loops, consider templates, `std::variant` with `std::visit`, or batching by type.
- **Exceptions.** Zero-cost on the happy path in common ABIs, expensive when thrown. Do not use them for control flow in hot loops.
- **Layout.** Struct of arrays and hot/cold splitting for big scans (`gas-code-cache-locality`).
- **Algorithms.** `std::sort`, `std::nth_element`, `std::partial_sort`, and parallel execution policies (`std::execution::par_unseq`) where your standard library supports them.

## Toolchain

- LTO and PGO (`gas-code-compiler-optimization`).
- Check vectorization with `-Rpass=loop-vectorize` (Clang) or `-fopt-info-vec` (GCC) (`gas-code-simd-vectorization`).

## Correctness guardrails

- ASan, UBSan, and TSan builds in CI (`gas-code-sanitizers`). Optimizations amplify undefined behavior.
- `-Wall -Wextra` and clang-tidy (`performance-*` checks flag unnecessary copies and similar issues).

## Pitfalls

- `std::endl` in output loops flushes every line; use `'\n'`.
- `shared_ptr` copies in hot code do atomic reference count updates. Pass by reference or use `unique_ptr`.
- `std::unordered_map` with a poor hash or many rehashes; call `reserve`.

## Checklist

- [ ] Release build with symbols and frame pointers
- [ ] Benchmark checked in, profile taken
- [ ] Containers, copies, and allocations reviewed in the hot path
- [ ] clang-tidy performance checks clean
- [ ] Sanitizer builds pass

## Sources

- C++ Core Guidelines, Performance section: https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines#S-performance
- Google Benchmark: https://github.com/google/benchmark
- Abseil containers: https://abseil.io/docs/cpp/guides/container
- clang-tidy performance checks: https://clang.llvm.org/extra/clang-tidy/checks/list.html
- Agner Fog, Optimization manuals: https://www.agner.org/optimize/
