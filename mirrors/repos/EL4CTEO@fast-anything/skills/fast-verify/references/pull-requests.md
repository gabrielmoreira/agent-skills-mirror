# Choose the right regression check

## Git comparison over MCP

Review the code and commands that will run in each revision. Use trusted projects and disposable fixtures. For review without execution, inspect supplied evidence and diffs only.

| Scope | Call |
|---|---|
| Local edits against HEAD | `fast_guard` with the representative selector, e.g. `{"argv":["node","report.mjs"]}`. Omitting `head` selects the working tree. |
| Two committed revisions | `fast_guard` with `{"base":"main","head":"HEAD","workload":"report","slowdown":0.03}`. Substitute actual references and configured workload. |
| Resource regression | Add a resource `goal` and a separate `growth` allowance, e.g. `{"base":"main","head":"HEAD","workload":"report","goal":"cpu","growth":0.05,"slowdown":0.03}` for 5% CPU growth and 3% elapsed slowdown. |
| Locate a demonstrated committed regression | Keep the same selector and limits. Use `fast_guard` with `action:"investigate"`, a known good `base` and the failing `head`. Here omitting the head selects the HEAD commit. |

Read `regression.baseline`, `candidate`, `status`, `comparisons`, scope and reasons. A successful tool call can still report a regression. Separate elapsed and resource verdicts. Treat an output mismatch as a correctness failure. For missing evidence inspect dependency drift, incomplete checks, sample noise and platform coverage. Fast Anything uses current dependencies. Report `incomplete` searches as a range. A first-parent transition assumes one regression and does not establish a unique cause.

## Policy-based PR review

The complete PR workflow uses the CLI. If limited to MCP, report the narrower Git comparison and identify missing policy checks.

1. For trusted committed refs, preview `fast pr --base REF --head REF --dry-run --json`. Confirm the target's `.github/fast-anything.json`, common ancestor, exact head and scope. Run without `--dry-run` only when authorized. Add `--patch FILE` with a fresh destination only for a requested suggestion. Read `status` even on exit 0. Previews and skipped checks provide no performance evidence.
2. Preserve the submitted verdict. A regression still exits 3 even when `suggestion.status` is `verified`. Check behavior, case coverage, mutation evidence, every workload against the original baseline, head SHA and saved patch SHA-256. Before proposing application, inspect the diff and run `git apply --check FILE` at that head. Keep delivery and merge decisions separate.
3. For a withheld suggestion include the affected workload, metric, limit, range and reason. Use `--json --details` for numeric evidence. When a fix is requested, preserve the submitted behavior with a focused check. Work on a private copy of the head, compare behavior against the head and cost against the original baseline. Recheck all affected workloads.
