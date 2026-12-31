---
name: fast-resources
description: Use Fast Anything to measure or reduce CPU, RAM, GPU, VRAM and I/O, investigate memory growth, check service latency or enforce build size and delivery budgets.
---

# Choose the right Fast Anything measurement

Use the supplied workload or discover one with `fast_inspect` and `compact:true`. Run trusted commands on disposable data. Copies can affect external systems.

| User symptom | MCP route |
|---|---|
| CPU, peak memory, GPU or I/O | `fast_resources` with **one** selector, e.g. `{"argv":["node","report.mjs"],"runs":5,"maxMemory":"512MiB"}`. Alternatives are `workload`, `script` with optional `workspace`, or `scenario`. Omit `whole`. |
| Growth over time | Use [retention checks](references/leaks.md) with `fast_resources` and `action:"leaks"`. A single peak cannot diagnose retention. |
| Slow endpoint | For trusted local HTTP use `fast_resources` with `{"action":"service","scenario":"fast-service.json"}`. **Runs in the project. Writes persist.** For process counters in a copy, send just `scenario`. |
| Size or cost | Start with `fast_size` on an existing artifact. See [build comparisons and staged copies](references/size.md). |

## Interpret the bottleneck

Compare CPU seconds with elapsed time and concurrency. Check blocked I/O before optimizing compute. For RAM, distinguish peak allocation from growth across iterations. For high read volume count redundant passes and test batching. Measure the same inputs and preserve throughput. Reuse an existing profile for attribution.

## Decide what the evidence permits

Read [counter scope, limits and trial selection](references/counters.md) for missing readings, noise, resource optimization or regressions. If `coach.next` is present, including zero, inspect `actions[coach.next]`. Use its tool and arguments only within scope.

Report the workload, metric, units, scope, run count and worst cap violation. Label unavailable values unknown. For measurement requests stop there. For savings, use the same workload in a Fast Anything optimization session and require verified before/after evidence. Never relax the user's limits or apply a change without authorization.
