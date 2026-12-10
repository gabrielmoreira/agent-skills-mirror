---
name: gas-code-cache-locality
description: Use for /gas-code-cache-locality. Use when a hot loop is memory bound and you want to fix data layout, access order, and false sharing so the CPU caches work for you instead of against you.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Cache locality and data layout

A main-memory access costs on the order of a hundred cycles; an L1 hit costs a few. On modern CPUs, layout often matters more than instruction count.

## Signs you are memory bound

- High cache-miss counts or low instructions per cycle in `perf stat` (`gas-code-hardware-counters`).
- Speed drops sharply when the working set grows past L2 or L3 size.
- The roofline model puts the kernel under the memory bandwidth line (`gas-code-roofline-model`).

## Fixes, in order of payoff

1. **Contiguous storage.** Arrays of values beat linked lists, trees of pointers, and arrays of boxed objects. `std::vector` over `std::list`; `Vec<T>` over `Vec<Box<T>>`; numpy arrays over lists of floats.
2. **Access in memory order.** Iterate row-major arrays by row. Swap loop order on matrices before anything else.
3. **Struct of arrays (SoA) for hot fields.** If the loop reads `x` and `y` of a million particles but not their names, store `xs[]` and `ys[]` separately. Keeps cache lines full of useful bytes and helps vectorization.
4. **Hot and cold splitting.** Move rarely used fields out of the hot struct.
5. **Smaller types.** `float32` instead of `float64`, `u32` indices instead of pointers, bitsets instead of bool arrays, where precision allows.
6. **Blocking (tiling).** Process data in chunks that fit in cache, as in blocked matrix multiply.
7. **Prefetch friendly patterns.** Linear and strided access is prefetched by hardware. Random pointer chasing is not. Manual prefetch intrinsics rarely help; measure if you try.

## False sharing

Two threads writing different variables that sit on the same cache line (commonly 64 bytes on x86) bounce the line between cores.

- Symptom: a parallel loop scales badly even though threads share no data.
- Fix: pad or align per-thread counters to the cache line (`alignas(std::hardware_destructive_interference_size)` in C++17, `#[repr(align(64))]` or `crossbeam_utils::CachePadded` in Rust, `@Contended` on the JVM with the flag enabled), or accumulate locally and merge once.

## Pitfalls

- Assuming the 64-byte line size everywhere. Apple M-series cores use 128-byte lines. Query it or use the language constant.
- Converting to SoA where the code always touches all fields together. No win, more complexity.
- Microbenchmarks with working sets that fit in L1 hide the whole problem. Test with production sizes.

## Checklist

- [ ] Memory boundness confirmed with counters or a size sweep
- [ ] Containers contiguous, loops in memory order
- [ ] Hot fields split from cold, SoA considered for wide scans
- [ ] Per-thread writes padded or merged at the end
- [ ] Benchmark run at production working-set size

## Sources

- Ulrich Drepper, "What Every Programmer Should Know About Memory", 2007: https://people.freebsd.org/~lstewart/articles/cpumemory.pdf
- Hennessy and Patterson, *Computer Architecture: A Quantitative Approach*, 6th ed., Morgan Kaufmann, 2017.
- C++ `hardware_destructive_interference_size`: https://en.cppreference.com/w/cpp/thread/hardware_destructive_interference_size
