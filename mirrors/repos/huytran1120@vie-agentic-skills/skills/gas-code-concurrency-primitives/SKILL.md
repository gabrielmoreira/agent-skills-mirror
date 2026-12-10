---
name: gas-code-concurrency-primitives
description: Use for /gas-code-concurrency-primitives. Use when threads share mutable state and you must choose between locks, atomics, channels, and lock-free structures without introducing races, deadlocks, or contention.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Concurrency primitives

## Default order of preference

1. **No sharing.** Give each thread its own data, merge at the end.
2. **Message passing.** Channels or queues with one owner per piece of state.
3. **A mutex** around a small critical section.
4. **Read-write lock** only when reads dominate and the critical section is long enough to matter. Measure; RW locks are often slower than a plain mutex.
5. **Atomics** for counters, flags, and single-word state.
6. **Lock-free data structures** from a vetted library (crossbeam, folly, `java.util.concurrent`, Boost.Lockfree). Do not write your own unless that is the research.

## Locks done right

- Keep critical sections short. No I/O, no callbacks into unknown code, no allocation if avoidable, while holding a lock.
- Fixed global lock order to prevent deadlock. Document it.
- Prefer scoped guards (RAII, `with`, `defer`) so unlocks are not forgotten.
- Contended locks show up as off-CPU time and in lock profilers (JFR lock events, Go `pprof` mutex and block profiles, `perf lock`).
- Reduce contention by sharding (N locks keyed by hash), or by per-thread buffers flushed in batches.

## Atomics and memory ordering

- Sequentially consistent ordering is the safe default. Weaker orderings (acquire, release, relaxed) are an optimization; use them only with a written argument for why they are correct.
- Release on the writer plus acquire on the reader publishes data safely.
- Relaxed is fine for statistics counters that nobody synchronizes on.
- Watch for the ABA problem in compare-and-swap loops; use tagged pointers, hazard pointers, or epoch-based reclamation (crossbeam-epoch).

## Verification

- ThreadSanitizer for C, C++, Rust (nightly), and Go's `-race` detector (`gas-code-sanitizers`).
- Loom (Rust) explores thread interleavings for small tests. jcstress tests JVM concurrency.
- For protocols with several actors, model them in TLA+ (`gas-code-tla-plus`).

## Pitfalls

- Double-checked locking without proper atomics or `volatile` (Java) is broken.
- Condition variables need a predicate loop: spurious wakeups happen.
- Holding a lock across an `await` in async code blocks the executor or deadlocks (`gas-code-async-io`).
- `Arc<Mutex<T>>` everywhere in Rust is a design smell; restructure ownership first.

## Checklist

- [ ] Sharing minimized, ownership written down
- [ ] Lock order documented, no I/O under locks
- [ ] Every non-SeqCst atomic has a written justification
- [ ] Race detector or TSan run on the concurrent tests
- [ ] Contention measured before and after

## Sources

- Herlihy, Shavit, Luchangco, Spear, *The Art of Multiprocessor Programming*, 2nd ed., Morgan Kaufmann, 2020.
- Mara Bos, *Rust Atomics and Locks*, O'Reilly, 2023: https://marabos.nl/atomics/
- C++ memory model, `std::memory_order`: https://en.cppreference.com/w/cpp/atomic/memory_order
- Brian Goetz et al., *Java Concurrency in Practice*, Addison-Wesley, 2006.
- Loom: https://github.com/tokio-rs/loom
