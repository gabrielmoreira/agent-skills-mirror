# Distinguish a peak from retained growth

Use `fast_resources` with `action:"leaks"` for repeated operations within one process. Two fresh copies each warm up and measure ten batches. Check the operation, imports, server startup and fixtures first. Their effects recur across batches.

## Choose a probe

- For an existing `fast-leaks.json`, call `{"action":"leaks"}`. A function configuration can specify `{"file":"app.mjs","name":"processRequest","inputs":[[73],[91]],"iterations":4}`. Set batch iterations in the configuration.
- For a module-level Python, Node or directly loadable TypeScript function, use `{"action":"leaks","focus":"app.py::total","inputs":"cases.json"}`. The inputs file contains 1–16 distinct JSON argument arrays, e.g. `[[4,8],[9,3]]`. Choose representative calls that exercise the suspected retention path.
- For a local service use `{"action":"leaks","scenario":"fast-service.json"}`. Launch one server directly. Avoid wrappers, reloaders and worker pools. Let pending work settle between batches. Keep the route sequence, inputs and response checks fixed.

Node and Python normally track retained allocations after garbage collection. For a service, `resident:true` requests an OS counter. Read `leaks.counter` for Windows private bytes or Linux/macOS RSS. These cover the direct process, include caches and allocator behavior, and provide no allocation sites. Keep the same counter on both sides of any comparison.

## Decide from both passes

Read `leaks.status`, `reason`, `callsPerBatch`, `thresholdBytes`, `bytesPerCall` and each pass's `trendBytes` and `noiseBytes`. Full output retains checkpoints and per-pass sites. Request it up front if you need a curve.

| Verdict | Next step |
|---|---|
| `growth` | Inspect recurring `sites` and retained owners. Check whether a bounded cache reaches capacity before calling this a leak. Missing sites are possible with native allocations and sampled Node stacks. |
| `stable` | Report the detection threshold, workload and duration. Slower growth can escape detection. |
| `inconclusive` | Check whether the passes disagree, whether the result changed, or whether noise dominates. Resolve instability first. Lengthen batches only if justified by the signal and budget. |

For a requested fix, repeat exactly the same probe against both versions. Compare retained bytes per call or request. Check mutations, writes and output separately. A lower peak alone cannot show that retention stopped.
