# Trace a bottleneck beyond a helper

## Follow a path

Use the full saved session when the compact answer omits relevant rows. Compare `scan.account` and `scan.libraries`, when available, with time in application code. If startup or waits dominate, identify the caller or workload boundary that can change that cost.

Inspect `architecture.opportunities[].edges` in the full response. A sampled edge establishes observed time for that caller and callee. A resolved site identifies a possible call, including its loop depth. The sampled time can cover several sites. Never sum adjacent inclusive times or assume a chain came from one invocation.

Use `fast_status` with `{"action":"context","session":"s1","focus":"src/report.ts::loadCustomers","compact":false}`. Trace `context.opportunity.operation` and inspect the call site. For generated modules, `context.runtime` identifies where dependency lines were measured. Use the original source focus for planning. Preserve the caution and validation from the architecture finding.

## Growth and historical evidence

- If growth is the question and new runs are authorized, vary only input size. For an existing size-aware driver use `fast_scan` with `{"action":"scale","argv":["node","report.mjs","{n}"],"sizes":[1000,2000,4000,8000],"compact":true}`. Choose 3–8 sizes spanning at least 4×. Inspect `scale.warnings` and exponent ranges. The session describes the largest input. Limit conclusions to the observed range.
- Compare saved profiles with `fast_status` and `{"action":"compare","before":"s1","after":"s2","compact":true}`. Confirm matching workloads and read `compare.notes` before interpreting changes. A changed profile suggests a hypothesis. A speedup claim requires independent verification.
