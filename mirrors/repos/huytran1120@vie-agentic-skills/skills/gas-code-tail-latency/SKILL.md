---
name: gas-code-tail-latency
description: Use for /gas-code-tail-latency. Use when averages look fine but users see slow requests, and you need to measure p99 correctly, avoid coordinated omission, and cut the tail.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Tail latency

At scale, the slowest request in a fan-out decides user-visible latency. If one request touches 100 backends, a 1% slow rate per backend makes most user requests slow.

## Measure it correctly

- Record full latency distributions with HdrHistogram or similar. Report p50, p90, p99, p99.9, max.
- Never average percentiles across hosts. Merge histograms instead.
- **Coordinated omission:** closed-loop load generators wait for a response before sending the next request, so they stop sending exactly when the system stalls and the stall vanishes from the data. Use a constant-arrival-rate generator (wrk2, k6 `constant-arrival-rate`, vegeta) and record latency from the intended send time.
- Test at the real request rate, and at 1.5x to 2x for headroom.

## Find tail causes

- GC pauses (JVM GC logs, Go GC traces, .NET GC events).
- Lock contention and queueing (`gas-code-concurrency-primitives`, `gas-code-throughput-queueing`).
- Cold caches after deploy or eviction.
- Background jobs (compaction, cron, log rotation) sharing the host.
- Noisy neighbors on shared VMs.
- Head-of-line blocking in a single connection or single-threaded loop.
- Slow outliers in input size. Plot latency against payload size.

## Cut the tail

- Remove the cause first: tune or switch GC (`gas-code-perf-jvm`, `gas-code-perf-go`), reduce allocation, move background work.
- Timeouts with budgets that shrink as the request travels down the call graph.
- **Hedged requests:** send a second copy to another replica if the first has not answered by about the p95; cancel the loser. Cap the extra load.
- Load shedding and admission control so overload produces fast failures, not slow everything.
- Keep utilization below the knee of the queueing curve.

## Pitfalls

- Optimizing p50 while p99 gets worse. Always report both.
- Hedging non-idempotent writes. Only hedge reads or idempotent calls.
- Dashboards that show only averages over one minute.

## Checklist

- [ ] Histograms, percentiles merged correctly
- [ ] Constant-rate load test, coordinated omission avoided
- [ ] Tail causes listed with evidence
- [ ] Fix verified at p99 and p99.9 under the target rate

## Sources

- Jeffrey Dean and Luiz Andre Barroso, "The Tail at Scale", Communications of the ACM 56(2), 2013.
- HdrHistogram: https://hdrhistogram.github.io/HdrHistogram/
- wrk2 and coordinated omission notes: https://github.com/giltene/wrk2
- k6 executors: https://grafana.com/docs/k6/latest/using-k6/scenarios/executors/
