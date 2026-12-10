---
name: gas-code-memory-profiling
description: Use for /gas-code-memory-profiling. Use when memory use is too high, grows over time, or garbage collection pauses dominate, and you need to find who allocates and who holds on.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Memory profiling

Two different questions. Ask the right one.

1. **Who allocates a lot?** (allocation rate, GC pressure, slow because of malloc)
2. **Who keeps memory alive?** (peak usage, leaks, out-of-memory)

## Tools

| Stack | Allocations | Retention, leaks |
|---|---|---|
| C, C++, Rust | heaptrack, Valgrind massif, jemalloc or tcmalloc heap profiling | heaptrack, LeakSanitizer (`-fsanitize=address`), Valgrind memcheck |
| Python | memray, tracemalloc, Scalene | memray, tracemalloc snapshots diff, `gc.get_referrers` |
| Go | `pprof -alloc_space`, `-alloc_objects` | `pprof -inuse_space` |
| JVM | JFR allocation events, async-profiler `-e alloc` | Heap dump plus Eclipse MAT, VisualVM |
| Node.js, browser | DevTools allocation sampling | Heap snapshots, compare two snapshots |
| .NET | dotnet-trace, dotnet-counters | dotnet-gcdump, dotnet-dump |

## Leak hunt workflow

1. Get a steady workload that should use flat memory (same request repeated).
2. Take a snapshot after warmup, run N more iterations, take another.
3. Diff the snapshots. Objects whose count grows with N are the suspects.
4. Walk retention paths to the root that holds them: a global cache with no bound, a listener never removed, a closure capturing a big object, a thread-local.
5. Fix, rerun the same N, confirm flat.

## Peak memory workflow

1. Record peak with the tool, not with `top` alone. Note RSS versus heap; RSS includes allocator fragmentation and mapped files.
2. Find the largest live allocations at the peak.
3. Typical fixes: stream instead of loading everything, use a compact representation (arrays of primitives instead of objects, `numpy` dtypes, `__slots__`, struct of arrays), release references early, cap caches.

## Allocation rate workflow

High allocation rate costs CPU even without leaks. Fixes live in `gas-code-allocation-reduction`.

## Pitfalls

- Reading `top` and blaming a leak when the allocator simply keeps freed pages. Check heap stats from the allocator or runtime.
- Forgetting that GC languages report memory lazily. Force a GC before snapshots when the tool allows it.
- Unbounded caches labelled as "memoization" (`functools.lru_cache(maxsize=None)` on unbounded keys).

## Checklist

- [ ] Question picked: allocation rate or retention
- [ ] Steady workload and two snapshots for leaks
- [ ] Retention path to a root named
- [ ] Fix confirmed with the same workload and numbers recorded

## Sources

- memray: https://bloomberg.github.io/memray/
- Python tracemalloc: https://docs.python.org/3/library/tracemalloc.html
- heaptrack: https://github.com/KDE/heaptrack
- Go diagnostics: https://go.dev/doc/diagnostics
- Chrome DevTools memory: https://developer.chrome.com/docs/devtools/memory-problems
