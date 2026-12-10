---
name: gas-code-hardware-counters
description: Use for /gas-code-hardware-counters. Use when a CPU-bound hot spot is found and you need to know why it is slow at the microarchitecture level: IPC, cache misses, branch mispredictions, and top-down analysis.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Hardware performance counters

A profile tells you where. Counters tell you why.

## First pass with perf stat

```bash
perf stat -e cycles,instructions,cache-references,cache-misses,branches,branch-misses ./bench
```

Read it like this:

- **IPC (instructions per cycle).** Modern wide cores can retire several per cycle. IPC well under 1 on a hot loop usually means stalls (memory or dependencies). High IPC means the core is busy; reduce instruction count instead.
- **Cache misses.** High last-level misses mean memory bound. Go to `gas-code-cache-locality`.
- **Branch misses.** A miss rate of several percent on a hot loop is expensive. Fix with branchless code, sorting data so branches become predictable, or lookup tables.

## Top-down microarchitecture analysis

Intel's Top-down Microarchitecture Analysis Method splits pipeline slots into four buckets: retiring, bad speculation, frontend bound, backend bound (memory or core). Drill into the biggest bucket.

- Linux: `perf stat --topdown` on supported CPUs, or `toplev` from pmu-tools.
- Intel VTune and AMD uProf present the same idea graphically.

| Biggest bucket | Typical fix |
|---|---|
| Backend memory bound | Data layout, blocking, smaller types |
| Backend core bound | Break dependency chains, vectorize, cheaper ops (no division in the loop) |
| Bad speculation | Predictable branches, branchless select |
| Frontend bound | Smaller hot code, PGO and BOLT (`gas-code-compiler-optimization`), fewer indirect calls |
| Retiring high | Do fewer instructions: better algorithm, SIMD |

## Practical notes

- Counters need permissions: `perf_event_paranoid` on Linux, or run with appropriate capability. Many cloud VMs expose few counters; use bare metal or a dedicated instance for this work.
- Measure the hot loop in isolation with a micro benchmark, then confirm the whole-program gain.
- Apple Silicon: use Instruments CPU Counters.

## Pitfalls

- Chasing counter numbers without a time win. The goal is time.
- Comparing counters across different CPU models.

## Checklist

- [ ] perf stat baseline with IPC, cache, branch numbers
- [ ] Top-down bucket identified
- [ ] Fix chosen from the table and time improvement confirmed

## Sources

- Ahmad Yasin, "A Top-Down Method for Performance Analysis and Counters Architecture", ISPASS 2014.
- Linux perf wiki: https://perf.wiki.kernel.org/
- pmu-tools (toplev): https://github.com/andikleen/pmu-tools
- Denis Bakhvalov, *Performance Analysis and Tuning on Modern CPUs*: https://github.com/dendibakh/perf-book
