---
name: gas-code-parallelism
description: Use for /gas-code-parallelism. Use when work is CPU bound and could use more cores, and you need to choose the decomposition, grain size, and runtime, and predict the speedup before building it.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Parallelism

## Predict before you build

- **Amdahl's law:** with serial fraction s, speedup on p cores is at most 1 / (s + (1 - s) / p). With 10% serial, 64 cores give under 9x.
- **Gustafson's law:** if the problem grows with the machine, scaled speedup can stay near linear. Know which regime the user is in.
- Measure the serial fraction with a profile before promising numbers.

## Pick the decomposition

| Shape | Approach | Tools |
|---|---|---|
| Independent items (map) | Data parallel over chunks | Rust rayon, C++ `std::execution::par`, TBB, OpenMP `parallel for`, Java parallel streams, Python `ProcessPoolExecutor` |
| Map then combine (reduce) | Per-worker partial results merged once | Same, with reduction clauses |
| Irregular recursive work | Fork-join with work stealing | rayon `join`, TBB, Java `ForkJoinPool`, Cilk-style runtimes |
| Stages with different costs | Pipeline with bounded queues | Channels, TBB flow graph |
| Many machines | Distributed (`gas-code-hpc-mpi`, Ray, Spark, Dask) | Only when one machine is not enough |

## Grain size

- Too fine: scheduling overhead dominates. Too coarse: load imbalance.
- Aim for tasks of at least tens of microseconds. Let work-stealing runtimes split adaptively.
- Measure speedup at 1, 2, 4, ... p workers and plot it. A curve that flattens early points at a serial section, memory bandwidth, or false sharing.

## Python specifics

- CPython threads do not run Python bytecode in parallel because of the GIL (free-threaded builds from 3.13 are experimental). Use processes, or release the GIL in native code (numpy, Numba `nogil`, Cython `with nogil`, PyO3 `allow_threads`).
- Process pools pay for pickling. Send indices or shared memory (`multiprocessing.shared_memory`), not big objects.

## Correctness

- Share nothing where possible. Each worker owns its slice and returns a result.
- Shared mutable state needs synchronization (`gas-code-concurrency-primitives`). Run ThreadSanitizer or the language race detector (`go test -race`) in CI (`gas-code-sanitizers`).
- Parallel floating-point reductions change summation order, so results differ in the last bits. Decide if that is acceptable or use a deterministic reduction tree.

## Pitfalls

- Oversubscription: nested pools (numpy's BLAS threads inside your process pool) fight for cores. Set `OMP_NUM_THREADS` or the BLAS thread count to 1 inside workers.
- Memory bandwidth ceiling: memory-bound loops stop scaling at a few cores. Check the roofline (`gas-code-roofline-model`).
- Random number generators shared across threads: use per-worker streams with independent seeds.

## Checklist

- [ ] Serial fraction measured, speedup predicted with Amdahl
- [ ] Decomposition and runtime chosen from the table
- [ ] Scaling curve measured at several worker counts
- [ ] Race detector or TSan clean
- [ ] Thread counts of nested libraries pinned

## Sources

- Amdahl, AFIPS 1967; John Gustafson, "Reevaluating Amdahl's Law", Communications of the ACM 31(5), 1988.
- Blumofe and Leiserson, "Scheduling Multithreaded Computations by Work Stealing", Journal of the ACM 46(5), 1999.
- McCool, Robison, Reinders, *Structured Parallel Programming*, Morgan Kaufmann, 2012.
- Rayon: https://docs.rs/rayon
- OpenMP specifications: https://www.openmp.org/specifications/
