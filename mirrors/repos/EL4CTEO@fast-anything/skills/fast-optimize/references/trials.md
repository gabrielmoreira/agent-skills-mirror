# Select and verify a trial

## Set the objective

- Use `speed` for elapsed time or `balanced` to weigh peak memory alongside time. For `memory`, `cpu`, `gpu` or `vram`, check the selected counter and the permitted elapsed increase. The default allowance is 5%. An explicit 2% limit uses `slowdown:0.02` or CLI `--max-slowdown 2`.
- For multiple objectives on `fast_optimize`, pass two or more distinct metrics from `speed`, `memory`, `cpu`, `gpu` and `vram`. The first is the primary goal. Keep any explicit `goal` consistent with it. For example, `--objectives speed,memory,cpu` maps to `{"objectives":["speed","memory","cpu"]}`. Read `decision` for measured changes and the selection reason. Review `tradeoffs.frontier` and `tradeoffs.rivals` before recommending a close result. Treat the other metrics as comparison evidence. Use explicit caps for hard constraints.
- Preserve the user's limits, such as `maxMemory:"512MiB"` and `maxTime:"2s"`. These apply to individual runs. The search `budget` is in seconds. Resumed searches and preparations inherit the session objective. Rechecking an older trial keeps the session’s current ceilings. The active multi-goal ranking takes precedence over a historical single goal. Specify both `goal` and `slowdown` to change a resource allowance and recheck winner eligibility.
- For additional project checks, preview the complete file with `fast_check` and `{"checks":"fast-checks.json","dryRun":true}`. Review commands and referenced files. Pass the same `checks` and the returned `check.planHash` as `planHash` to `fast_optimize`, or use `--checks FILE --plan-hash HASH` after `fast check --checks FILE --dry-run --json`. Only the plan file is pinned. Require every additional check to pass.

## Run bounded trials

Use `fast_optimize` to search within the requested budget and trial limit. For autonomous local search, a CLI example is `fast optimize --session ID --autonomous --budget 180 --limit 4`. Replace `s1` with the session ID in `{"session":"s1","autonomous":true,"budget":180,"limit":4}`. Use `noMemory:true` or `--no-memory` to ignore prior local results when ordering experiments. Inspect `search.tried`, `search.stop` and `winner`. A draft still needs editing and verification.

Autonomous search never applies patches. MCP does not invoke an external editor. Use CLI `--agent` only when the user has authorized that editor and any associated project access, provider disclosure and cost.

For direct built-in trials use `fast_optimize` with `action:"go"`. A `bundle:true` trial can combine up to three measured functions with built-in edits. For a custom change use `fast_prepare` with the session, exact focus and an available strategy. For example, `fast prepare --native --session ID --strategy algorithm --json`. In a same-language replay session, `also` can name up to seven more measured functions. Each selected function needs a real edit and its own replay. For explicit `whole:true` scans, use application file paths in `focus` and `also`, for example `{"session":"s1","mode":"native","focus":"src/filter.js","also":["src/keys.js"],"compact":true}`. Confirm each file runs and check the complete output. Workload-only validation does not establish per-function equivalence. Keep independent ideas in separate attempts from the same base.

## Protect behavior

Edit only the selected functions in the returned workspace. Inspect their callers, contracts and tests. Preserve order, duplicate matches, object identity, mutations, errors and writes. Before caching, check receiver state, invalidation and retained memory. Before overlapping waits, check data dependencies, rate limits and failure order. For emitted TypeScript edit the source and verify the configured build and loader regenerate and execute the intended module.

For NumPy, `python-matrix-chain` can regroup three compatible nonempty 2D C-contiguous plain arrays of the same native integer dtype without metadata. Its guard requires fewer scalar multiplications and no larger intermediate. Keep the original order for floats, mixed dtypes and custom operators. Test both branches.
