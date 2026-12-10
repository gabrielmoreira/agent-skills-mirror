---
name: gas-code-perf-jvm
description: Use for /gas-code-perf-jvm. Use when Java, Kotlin, or Scala code on the JVM is slow or pauses, and you need JMH benchmarks, JFR and async-profiler, JIT warmup awareness, allocation cuts, and garbage collector selection.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# JVM performance

## Measure

- **JMH** for micro benchmarks. It handles warmup, forking, dead-code elimination, and statistics. Hand-written `System.nanoTime()` loops are usually wrong.
- **Java Flight Recorder (JFR)**: low overhead, safe in production. `java -XX:StartFlightRecording=duration=60s,filename=rec.jfr`, open in JDK Mission Control.
- **async-profiler** for CPU, allocation, lock, and wall-clock flame graphs, including native frames.
- GC logs: `-Xlog:gc*:file=gc.log` (JDK 9+ unified logging).

## JIT awareness

- Code starts interpreted and gets compiled by C1 then C2 after it is hot. Measure steady state after warmup, and separately measure startup if users feel it.
- Startup options: Class Data Sharing (CDS/AppCDS), GraalVM Native Image, or CRaC-style checkpointing depending on the JDK and constraints.
- Megamorphic call sites (many implementations at one interface call) block inlining. Keep hot paths simple.

## Common wins

- **Allocation.** JFR allocation profiling. Avoid autoboxing (`List<Integer>` in hot numeric code; use primitive arrays or a primitive collections library), streams on tiny collections in hot loops, and string concatenation in loops.
- **Collections.** Pre-size `ArrayList` and `HashMap`. Use `ArrayDeque` over `LinkedList`.
- **Concurrency.** `java.util.concurrent` structures, `LongAdder` for hot counters, virtual threads (JDK 21+) for blocking-I/O-heavy servers. Do not pin virtual threads with long `synchronized` blocks on blocking calls in JDKs where that pins the carrier.
- **Escape analysis** can scalar-replace short-lived objects; small, local, non-escaping objects are cheap.

## Garbage collector choice

| Goal | Collector |
|---|---|
| Balanced default | G1 (default on server-class machines) |
| Very low pause, large heaps | ZGC (generational mode in recent JDKs), Shenandoah |
| Max throughput, batch jobs | Parallel GC |

Set `-Xms` equal to `-Xmx` in containers to avoid resize churn, and make sure the JVM sees the container memory limit (modern JDKs do by default). Tune by measuring pause times and throughput; do not copy flag lists from the internet.

## Pitfalls

- Benchmarking with too few iterations, so you measure the interpreter.
- `System.gc()` calls in code.
- Huge heaps with a pause-sensitive service on Parallel GC.

## Checklist

- [ ] JMH benchmark or JFR recording, not ad hoc timing
- [ ] Warmup and startup measured separately
- [ ] Allocation hot spots from JFR or async-profiler addressed
- [ ] GC chosen for the goal, pauses measured from GC logs

## Sources

- JMH: https://github.com/openjdk/jmh
- JDK Flight Recorder and Mission Control: https://docs.oracle.com/en/java/java-components/jdk-mission-control/
- async-profiler: https://github.com/async-profiler/async-profiler
- HotSpot GC Tuning Guide: https://docs.oracle.com/en/java/javase/21/gctuning/
- JEP 444, Virtual Threads: https://openjdk.org/jeps/444
- Scott Oaks, *Java Performance*, 2nd ed., O'Reilly, 2020.
