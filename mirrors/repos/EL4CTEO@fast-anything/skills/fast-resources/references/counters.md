# Read counters and choose the next tool

## Match the measurement to the request

`fast_resources` returns a standalone `resources` report. Its `seconds` and `metrics[key].median` summarize repeated executions of one workload. Check `runs`, `outputChecked`, each `unit` and `scope`. A standalone measurement supplies no optimization session or before/after proof. If individual samples matter, request full output on the first call. Repeating a resource call runs the work again.

| Question | What the report actually measures |
|---|---|
| Did RAM fall? | On Windows `memory` is peak committed memory for the job including children. `resident` measures peak working set of the direct process only. State which moved if they disagree. Unix peak RSS covers the largest individual process. |
| Is the CPU busier? | `cpu` is CPU time. Parallel workers can accumulate more CPU seconds than wall seconds. Report both quantities. |
| Is the disk saturated? | `read` and `write` count I/O volume within the stated scope. Windows counts transfers, Linux counts storage blocks. These values alone cannot establish device utilization. |
| Was the GPU measured? | `gpu` is sampled engine time in ms and `vram` is sampled dedicated memory. For missing readings, check process ownership and sample duration. Launch the GPU program directly if representative. `directGpu` excludes child processes and cannot validate a missing job reading. |
| Is a request slower? | With `action:"service"`, inspect `service.routes`, route `p95Ms`, `medianMs`, `requestsPerSecond` at service level and separate `startupMs`. Compare identical routes, concurrency, warmup and responses. A command measurement includes launch and driver work. |

If output changes between runs, examine fixtures, state and process startup. Preserve output checks. A failed workload has no valid resource comparison.

For a small elapsed-time target, `fast_resources` with `{"action":"noise","session":"s1"}` reruns an unchanged command from a saved scan. Alternatively supply the command selector alone with `action:"noise"`. Each round uses three runs. Inspect `noise.rating`, `provable.gain`, `curve` and `budgetLimited`. A null gain means none of the tested levels met the detection criterion. This does not establish a saving or resolve a missing resource counter.

## Enforce caps

- Use `maxTime`, `maxCpu`, `maxGpu` in ms or s and `maxMemory`, `maxVram`, `maxRead`, `maxWrite` in explicit byte units. For example, `512MiB` differs from `512MB`.
- Check `resources.limits.checks` or `attempt.result.timing.limits.checks`. For each cap compare `requested`, `observedMax`, `above`, `runs` and `status`. A single overrun fails even if the median passes. Missing measurements leave that check unavailable. Caps are evaluated after execution and provide no operating system quota.
- A measurement's caps do not transfer into another session. Pass them explicitly when starting optimization and verify the returned objective.

## Move from measurement to a change

When asked to optimize, use `fast_scan` with the same selector and data, then `fast_plan` with its session, e.g. `{"session":"s1","goal":"memory","mode":"native","slowdown":0.02,"maxMemory":"512MiB"}`. Replace the ID and limits with the actual requirements. Use the returned prepare action for a custom edit, or `fast_optimize` with that session and the same objective for built-in trials.

- Choose `memory`, `cpu`, `gpu` or `vram` for the required saving. The default elapsed slowdown allowance is 5%. An explicit `slowdown:0.02` permits 2%. Treat I/O as a measured side effect or set absolute caps. There is no I/O goal.
- With `fast_optimize`, `objectives:["memory","speed"]` requires memory improvement and ranks eligible trade-offs. Use hard caps for mandatory ceilings. Inspect `decision`, `tradeoffs.frontier` and `winner`.
- Check the winning `result.timing.resources[goal]` for units and medians. A ratio of 0.75 means 25% lower consumption. Include elapsed time and behavior checks. A favorable secondary reading alone cannot prove the primary goal.
- To compare Git revisions use `fast_guard`, e.g. `{"base":"main","head":"HEAD","workload":"report","goal":"cpu","growth":0.05,"slowdown":0.03}`. Here the two limits allow 5% CPU growth and 3% more elapsed time. Inspect `regression.comparisons` for both verdicts. Use configured workload names and local revisions.
