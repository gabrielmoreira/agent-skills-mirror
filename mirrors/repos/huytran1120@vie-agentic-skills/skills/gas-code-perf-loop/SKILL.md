---
name: gas-code-perf-loop
description: Use for /gas-code-perf-loop. Use when code is correct but too slow and you need one disciplined cycle of measure, find the bottleneck, change one thing, and prove the win.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# The performance loop

Every speedup in this category runs through this loop. No exceptions for "obvious" fixes. Obvious fixes are wrong often enough to cost more than the measurement.

## Step 1, name the metric and the target

Write it down before touching code:

```text
metric: p99 latency of POST /score, 200 RPS, prod-like payloads
now:    410 ms
target: under 150 ms
budget: no new infra, memory under 2 GB
```

One metric. If the user says "make it faster", pick the number they would notice (wall time of the command, p95 of the endpoint, frames per second, cost per run) and confirm it.

## Step 2, build a repeatable measurement

- A benchmark or load script that someone else can rerun (`gas-code-benchmarking`).
- Fixed input data that looks like production in size and shape. Toy inputs hide the real cost.
- Record hardware, build flags, and versions next to the number.

## Step 3, find where the time goes

Profile. Do not read code and guess.

- CPU bound: `gas-code-cpu-profiling`.
- Memory or GC bound: `gas-code-memory-profiling`.
- Waiting on I/O, locks, or the network: wall-clock or off-CPU profiling, tracing, and `gas-code-async-io`.
- Unsure whether the CPU is the limit: `gas-code-hardware-counters` and `gas-code-roofline-model`.

Rule of thumb from Amdahl's law: if a function is 10% of the time, making it infinitely fast saves 10%. Go after the biggest bar first.

## Step 4, pick the cheapest lever that can hit the target

Work top down. Higher levels usually win by orders of magnitude, lower levels by percentages.

1. Do less work: skip, batch, cache (`gas-code-caching-memoization`), or remove a feature nobody uses.
2. Better algorithm or data structure (`gas-code-complexity-audit`, `packs/domains/algorithms/ENGAGE.md`).
3. Better data layout and fewer allocations (`gas-code-cache-locality`, `gas-code-allocation-reduction`).
4. Parallelism or async (`gas-code-parallelism`, `gas-code-async-io`).
5. Compiler and runtime flags (`gas-code-compiler-optimization`).
6. Vectorization or GPU (`gas-code-simd-vectorization`, `gas-code-gpu-cuda-kernels`).

## Step 5, change one thing and re-measure

- One change per measurement. Two changes at once means you do not know which one helped or which one hurt.
- Run the same benchmark, same machine, same input. Compare distributions, not single runs.
- Check correctness with the existing tests after every change. A fast wrong answer is a regression.

## Step 6, keep or revert

Keep the change only if the win is outside the noise and worth the added complexity. Revert otherwise, and write down that you tried it.

## Record

```text
baseline: p99 410 ms (n=5 runs, sd 12 ms)
change 1: batch DB reads in score() -> p99 190 ms  KEEP
change 2: orjson instead of json     -> p99 186 ms  REVERT (inside noise)
change 3: precompute feature table   -> p99 120 ms  KEEP
```

## Pitfalls

- Optimizing code that is not on the hot path.
- Benchmarking a debug build.
- Reporting the best of N runs instead of the median and spread.
- Shipping a micro-optimization that makes the code unreadable for a 2% win.

## Checklist

- [ ] Metric, current value, and target written down
- [ ] Repeatable benchmark with production-shaped input
- [ ] Profile taken before the first change
- [ ] One change per measurement, tests green after each
- [ ] Kept changes beat the noise; the log lists reverted attempts too

## Sources

- Gene Amdahl, "Validity of the single processor approach to achieving large scale computing capabilities", AFIPS 1967.
- Brendan Gregg, *Systems Performance: Enterprise and the Cloud*, 2nd ed., Addison-Wesley, 2020.
