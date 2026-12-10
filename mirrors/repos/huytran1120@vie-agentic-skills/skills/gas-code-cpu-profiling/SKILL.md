---
name: gas-code-cpu-profiling
description: Use for /gas-code-cpu-profiling. Use when you need to find which functions burn CPU time, with sampling profilers and flame graphs, before deciding what to optimize.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# CPU profiling

## Sampling first

Sampling profilers interrupt the program at a fixed rate and record the stack. Overhead is low and the picture is honest. Instrumenting profilers (adding timing to every call) distort small functions. Start with sampling.

| Stack | Tool |
|---|---|
| Linux native (C, C++, Rust, Go, anything with symbols) | `perf record -g` then `perf report`, or flame graphs |
| Python | py-spy (`py-spy record -o out.svg -- python app.py`), Scalene, cProfile for call counts |
| Go | `pprof` (`go test -cpuprofile`, `net/http/pprof`, `go tool pprof -http=:8080`) |
| JVM | async-profiler, Java Flight Recorder (JFR) |
| Node.js | `node --cpu-prof`, Chrome DevTools, 0x |
| .NET | `dotnet-trace`, PerfView, Visual Studio profiler |
| macOS | Instruments (Time Profiler) |
| Intel or AMD deep dive | Intel VTune, AMD uProf |

## Read a flame graph

- X axis is the share of samples, not time order. Wide boxes are where time goes.
- Y axis is stack depth. Look for wide plateaus near the top: that function itself burns CPU.
- A wide box with many thin children means time is spread out; optimize the caller's algorithm instead.
- Compare two flame graphs (differential flame graphs) before and after a change.

## Get good stacks

- Build with symbols in release mode (`-g` with optimization on, Rust `debug = true` in the release profile, Go keeps symbols by default).
- Frame pointers make `perf` stacks reliable (`-fno-omit-frame-pointer`). Otherwise use `perf record --call-graph dwarf`.
- For JIT languages, enable the perf map so native profilers can name JIT frames (`--perf-basic-prof` in Node, `-XX:+PreserveFramePointer` plus async-profiler on the JVM, `python -X perf` on CPython 3.12+).

## On-CPU versus off-CPU

A CPU profile only shows time spent running. If wall time is high but CPU is low, the program is waiting: on I/O, locks, sleeps, or the scheduler. Use off-CPU analysis (`offcputime` in BCC, wall-clock mode in py-spy with `--idle`, async-profiler `-e wall`) or tracing.

## Workflow

1. Reproduce the slow case with realistic input for at least several seconds of samples.
2. Record a profile. Save the raw file, not only a screenshot.
3. Name the top three frames by self time and by total time.
4. Form one hypothesis per frame ("this is quadratic", "this allocates per row", "this lock is contended").
5. Hand the hypothesis to `gas-code-perf-loop` step 4.

## Pitfalls

- Profiling a debug build. The hot spots move in release.
- Profiling for one second. Too few samples to see anything under 5%.
- Trusting cProfile timings for tiny functions. Its overhead inflates them; use py-spy or Scalene for timing.
- Ignoring the kernel. If `perf` shows time in syscalls, the fix is fewer syscalls (batching, buffering), not faster user code.

## Checklist

- [ ] Release build with symbols and usable stacks
- [ ] Enough samples on a realistic workload
- [ ] On-CPU versus off-CPU decided
- [ ] Top frames named with one hypothesis each
- [ ] Raw profile saved next to the benchmark result

## Sources

- Brendan Gregg, Flame Graphs: https://www.brendangregg.com/flamegraphs.html
- Linux `perf` wiki: https://perf.wiki.kernel.org/
- py-spy: https://github.com/benfred/py-spy
- Go diagnostics and pprof: https://go.dev/doc/diagnostics
- async-profiler: https://github.com/async-profiler/async-profiler
- Python perf profiling support: https://docs.python.org/3/howto/perf_profiling.html
