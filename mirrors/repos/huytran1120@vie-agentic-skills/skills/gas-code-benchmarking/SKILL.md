---
name: gas-code-benchmarking
description: Use for /gas-code-benchmarking. Use when you need a benchmark whose numbers you can trust: warmup, noise control, enough samples, and a fair comparison between two versions.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Benchmarks you can trust

A benchmark is an experiment. Treat it like one.

## Pick the right level

| Level | Tool examples | Good for |
|---|---|---|
| Micro (one function) | Google Benchmark (C++), Criterion (Rust), JMH (JVM), BenchmarkDotNet (.NET), `testing.B` (Go), pytest-benchmark, pyperf | A hot loop you already found with a profiler |
| Command | hyperfine | CLI tools, build steps, scripts |
| Service | wrk2, k6, vegeta, Locust | Latency under a fixed request rate |
| End to end | The real workload replayed | Final proof before shipping |

Micro benchmarks lie the most. Always confirm a micro win at a higher level.

## Control the noise

- Same machine, same power settings. On laptops plug in and disable turbo or at least note it. On Linux, `pyperf system tune` sets a stable state for Python benchmarks.
- Close other heavy processes. CI runners are noisy; use them for trends, not for 2% claims.
- Pin CPU frequency or cores when you need small effects (`taskset`, `cpupower`).
- Warm up. JITs (JVM, V8, .NET, PyPy) and caches need iterations before steady state. JMH and BenchmarkDotNet do this for you; hand-rolled loops do not.

## Defeat the optimizer, honestly

Compilers delete work whose result is unused. Use the harness escape hatch:

- C++: `benchmark::DoNotOptimize(x)` and `benchmark::ClobberMemory()`.
- Rust: `std::hint::black_box(x)`.
- JMH: return the value or use a `Blackhole`.
- Go: assign to a package-level sink variable.

Also make sure the input is not a compile-time constant the compiler can fold.

## Sample enough and report distributions

- Run many iterations and several separate process launches. Report median and spread (IQR or standard deviation), plus the sample count.
- For latency report percentiles (p50, p90, p99, max), never only the mean.
- Compare two versions with a statistical test or a tool that does it: Criterion and BenchmarkDotNet print change estimates; `benchstat` does it for Go; `pyperf compare_to` for Python.
- Interleave A and B runs (ABAB) so drift over time does not favor one side.

## Fair comparison rules

- Same input data, same build mode (release, same flags), same versions of dependencies.
- Measure what users feel. A faster parser that makes the whole request slower is not faster.
- Keep the benchmark in the repo next to the code, with a one-line command to run it.

## Pitfalls

- Coordinated omission in load tests: a closed-loop tool that waits for each response hides queueing. Use a constant-rate tool such as wrk2 (`gas-code-tail-latency`).
- Timing with a low-resolution clock. Use a monotonic high-resolution clock (`std::chrono::steady_clock`, `time.perf_counter_ns`, `System.nanoTime`, `Instant`).
- Including setup (file loads, JIT compile, connection setup) inside the timed region by accident.
- Benchmarking tiny inputs that fit in L1 cache when production data does not.

## Done when

- The benchmark runs from one documented command.
- Results show median, spread, and sample count, with the machine and build recorded.
- A before and after comparison exists and the difference is outside the noise.

## Checklist

- [ ] Right level chosen, micro wins confirmed at a higher level
- [ ] Warmup handled and results kept alive with the harness sink
- [ ] Release build, recorded flags and hardware
- [ ] Distributions reported, A/B interleaved or compared with a stats tool

## Sources

- JMH: https://github.com/openjdk/jmh
- Google Benchmark user guide: https://github.com/google/benchmark/blob/main/docs/user_guide.md
- Criterion.rs book: https://bheisler.github.io/criterion.rs/book/
- hyperfine: https://github.com/sharkdp/hyperfine
- pyperf documentation: https://pyperf.readthedocs.io/
- Gil Tene, "How NOT to Measure Latency" (talk), and wrk2: https://github.com/giltene/wrk2
