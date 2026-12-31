# Resolve an underspecified request

## Select a workload

- On fresh work, inspect scripts and what they launch before execution. Use one selector for `fast_scan`. A named workload takes `{"workload":"invoices","compact":true}`. For a package use `{"workspace":"apps/report","script":"bench","compact":true}`. For an explicit command pass an argument array, with no shell syntax. Omit `whole` to profile functions.
- If discovery finds nothing, inspect the project's documented offline entry points. Ask for the missing scenario or input if a representative run would require live credentials, destructive writes or a guess about intended behavior. Never substitute a toy workload.
- If the user asks for an entire codebase, identify distinct workloads and the boundaries they cover. Reuse sessions only for the same inputs and checks. Keep separate results for unrelated operations. A small helper can be irrelevant to end-to-end time.
- For local HTTP, review the scenario and server first. `fast_resources` with `action:"service"` writes directly in the project. Its default action with `scenario` measures counters in a copy.

## Bind checks and resume

- Preview with `fast_check` and `{"dryRun":true,"compact":true}`. Inspect the commands, referenced inputs and scope. Pair `checks` with `check.planHash` as `planHash` on `fast_optimize`. Only the plan file is pinned. Re-review changed dependencies. A check selected with `only` covers just that ID.
- Pin the matching session from `fast_status` history. On resume omit fresh workload fields, including `whole`, `quick`, `noInfer` and `profileCommand`. Resolve missing IDs through history before retrying. Never substitute the newest session silently.
- For saved profiles use `fast_status` with `{"action":"compare","before":"s1","after":"s2","compact":true}`. Treat this as a diagnostic indication. For Git comparisons use `fast_guard` with a known good `base`.
- If a check, counter or replay disagrees, inspect the saved session with `compact:false`. Avoid running the workload again just to expand a response. Preserve the thresholds, workload and output checks.
