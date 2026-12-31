# Audit a Fast Anything 4.5 attempt

## Find the exact evidence

Use `fast_status` with `session` and `compact:false` to read saved results without executing code. Find the requested `attempts[].id`. Compact lists flatten `status`, `reason` and `timing`, and can omit evidence for other attempts. A verification response contains `attempt.result` directly. Keep the requested ID, `currentAttempt` and `winner` distinct. Read the actual diff for that attempt. Check that the code still performs the same work, handles edge cases and preserves the measured workload.

## Verify or recover a private draft

1. Read the selected draft through `fast_status`, e.g. `{"action":"context","session":"s1","attempt":"a1","lines":"1:40"}`. Use the real IDs, one-based ranges up to 100 lines and an exact prepared `focus` path for an additional file. Distinguish `draftSource` from the original profile context. If `editable:false`, review the saved patch or prepare a fresh trial.
2. Submit the intended replacements to `fast_verify`, e.g. `{"session":"s1","attempt":"a1","edits":[{"file":"lib.py","oldText":"return len(list(items))","newText":"return len(items)"}]}` only when `items` is a plain list. Each match must be unique in the current draft. Supply changes for all prepared files. If directly edited in the returned workspace, verify with both IDs alone.
3. Preserve the current objective, allowance and caps. MCP `gain:0.05` means 5%. An explicit `slowdown` requires a resource `goal`. Supply `build` only for an authorized port. Preserve previously reviewed checks.

For project checks, preview `fast_check` with `{"dryRun":true}` and inspect commands and referenced files. The hash covers the plan file only. For a trusted standalone run, pass `checks` and the returned `check.planHash` as `planHash` to `fast_check`. Inspect `check.status` and each result. A rerun with `only` isolates a failure. For validation bound to a search, pass the same pair to `fast_optimize`. Use a new scan for a changed plan.

| Signal | Recovery |
|---|---|
| `missingEdit` or `needs-edit` | Read the named file in the pinned draft. If `projectChanged`, preserve the user's live edits. Never import or undo them automatically. |
| Stale or ambiguous `oldText` | Reread the draft and include enough surrounding text to isolate one match. A path outside the selection requires a new preparation. |
| Lost response or cancellation | Read status and draft before retrying. If the intended edit is already present, omit `edits` on resume. |
| `rejected` | Read `result.reason` even for an MCP error. Fix the mismatch, failed check or cap breach before another trial. Preserve thresholds and outputs. |
| `inconclusive` | Identify missing coverage, missing counters or noise. A rerun cannot restore absent call capture. Correct the workload or collect better evidence first. |
| `draftChanged` | The diff is saved evidence for an earlier edit. Review the current draft separately. Verify intended changes in an editable trial before delivery. |

## Audit behavior

- Compare `scan.stdoutChecks`, `scan.stdoutPolicy` and `result.observed` for actual stdout, file and state coverage. Check `result.level` and `fallback`. If only the whole workload was checked, disclose the limits on function and external side-effect coverage.
- Review `result.checks` and any `testCounts` for dropped tests. For a reviewed plan, match `result.suite.planHash` with `reviewPlan.planHash`. Require all planned steps to pass. A single filtered check cannot validate the plan.
- For replay, inspect `result.replay.adapter` and target counts. Distinguish recorded, provided, held-out, generated and skipped cases. Function adapters cover returns and argument mutations. Command adapters check stdout per input. Check write coverage separately. Report `replay.caught` of `replay.mutants` even for a `keep` with limited coverage. In `targets[].counts.mutations`, separate surviving errors from inconclusive checks. Add cases that expose missed behavior before relying on the result. For ports verify the intended compiled path and fallback behavior.

## Audit performance and eligibility

- Read `result.timing`. Inspect the baseline, trial and unchanged control in `samples`. Speedup is before divided by after. A 2× speedup saves 50% elapsed time. Review the 95% interval, noise and minimum gain. `extendedFrom` records an extension, `settled` early stopping and `paired.proves` whether paired wins justified acceptance. Trust the engine's full verdict over rounded medians.
- `timing.recheck` recalculates from the same data. Investigate disagreement. For noise, use `fast_resources` with `{"action":"noise","session":"s1"}` only if further measurements are authorized. This reruns an unchanged command, excludes service scenarios and estimates `noise.provable.gain`. A null gain means no tested level qualified. Avoid repeated blind retries.
- For a resource goal read `timing.resources[goal]`. Ratio is after divided by before. Check `maxSlowdown` and every requested `timing.limits.checks` entry. One overrun fails. Missing readings remain unknown. For multiple goals inspect `decision.measurements`, exclusions and `tradeoffs.frontier`. Ranking scores do not represent savings.
- Require the reviewed ID to equal `winner`, its status to be `keep` and its saved evidence to match the requested constraints. If confirmation was requested, require `confirmation.status:"passed"` for this ID and patch. Review the earlier selection in `previous` separately. Fresh confirmation reruns the same patch. A pending or failed confirmation leaves no deliverable substitute.

For a requested report use `fast_report` with the session. Its files can contain private paths and arguments. Keep them local. To independently recount saved full JSON from a Fast Anything checkout, use `node scripts/qa/recount.mjs result.json`.
