---
name: gas-code-allocation-reduction
description: Use for /gas-code-allocation-reduction. Use when profiles show heavy allocation, garbage collection, or malloc time, and you want to cut allocations with reuse, arenas, capacity planning, and value types.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Allocation reduction

## Find them first

Use the allocation view of your profiler (`gas-code-memory-profiling`): Go `-alloc_objects`, JFR allocation events, memray, heaptrack, DevTools allocation sampling, BenchmarkDotNet `[MemoryDiagnoser]`. Fix the top allocation sites, not random ones.

## Techniques

- **Reserve capacity.** `vector::reserve`, `Vec::with_capacity`, `make([]T, 0, n)`, `new ArrayList<>(n)`, `StringBuilder(n)`. Removes repeated growth copies.
- **Reuse buffers** across iterations: clear and refill instead of creating new.
- **Pools** for expensive objects with clear lifetimes: Go `sync.Pool`, .NET `ArrayPool<T>`, object pools for large buffers. Pools add complexity and can hold memory; measure.
- **Arenas or bump allocators** for many objects that die together (per request, per frame, per parse): `bumpalo` in Rust, `std::pmr::monotonic_buffer_resource` in C++, region allocators in game engines.
- **Value types and stack allocation.** Structs over classes for small data in C#, `SmallVec` or `arrayvec` in Rust, small-buffer optimizations in C++, avoiding boxing in Java and C#.
- **Views instead of copies.** `string_view`, `std::span`, Rust slices and `&str`, `Span<T>` and `Memory<T>` in .NET, `memoryview` in Python, numpy views.
- **Avoid hidden allocations.** Closures that capture, string formatting in hot loops, iterator adaptors that collect, varargs, autoboxing, exceptions used for control flow, logging that formats arguments even when the level is off.
- **Escape analysis friendliness.** In Go and on the JVM, keep short-lived objects local so the compiler can stack allocate them. Check with `go build -gcflags=-m`.
- **Faster allocators** as a last broad lever: jemalloc or mimalloc can help allocation-heavy native programs. Measure; it is not universal.

## Pitfalls

- Reusing a buffer that someone else still references (aliasing bugs). Make ownership clear.
- Object pools for cheap objects in GC languages; modern young-generation GCs make short-lived allocation cheap, and pools can make old-generation GC worse.
- Premature arena use that complicates lifetimes in code that is not hot.

## Checklist

- [ ] Top allocation sites from a profiler
- [ ] Capacity reserved where sizes are known
- [ ] Views instead of copies on the hot path
- [ ] Allocation count and GC time measured before and after

## Sources

- Go diagnostics and escape analysis flags: https://go.dev/doc/diagnostics
- .NET `ArrayPool<T>`: https://learn.microsoft.com/dotnet/api/system.buffers.arraypool-1
- C++ polymorphic memory resources: https://en.cppreference.com/w/cpp/memory/monotonic_buffer_resource
- The Rust Performance Book, Heap Allocations: https://nnethercote.github.io/perf-book/heap-allocations.html
- mimalloc: https://github.com/microsoft/mimalloc
