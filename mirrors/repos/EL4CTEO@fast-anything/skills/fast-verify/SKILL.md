---
name: fast-verify
description: Check a pull request for performance regressions, review Fast Anything trials, verify a proposed fix or handle authorized application and rollback.
---

# Review optimization evidence

## Review a pull request

For trusted committed revisions, preview `fast-anything pr --base REF --head REF --dry-run --json`. Confirm the target policy, common ancestor, head and project scope. Run the same command without `--dry-run` when execution is authorized. Add `--patch FILE` with a fresh destination to save a verified suggestion. The report is disposable and independent of session history.

Keep the submitted verdict separate from the suggested patch. A regression still exits 3 when `suggestion.status` is `verified`. Check the recorded, held-out and mutation evidence, every workload against the original baseline, the head SHA and the saved patch SHA-256. A changed hotspot is a lead. Treat a first-parent transition as conditional on a single regression. Report skipped checks and unavailable counters explicitly. Review the diff and use `git apply --check FILE` at the reported head before seeking approval. Never apply a patch solely because the review verified it.

If a suggestion is withheld, report the affected task, metric, limit, measured range and reason. Use `--json --details` for the numeric readings. When asked to fix it, start from the submitted head and preserve its intended behavior. Add a focused check for that behavior. Use a separate optimization session or a disposable working copy for the edit. Compare the fix with the submitted head for correctness and with the original baseline for cost. Rerun every affected workload. Report any mismatch or uncertainty, identify who wrote the patch and leave the merge decision to the reviewer.

## Identify the trial

Use `fast_status` with `{"action":"history"}` to locate the session, then inspect that `session`. Confirm the workload, attempt ID, session objective and attempt objective. Use `fast_status` with `action:"context"`, the session and the attempt for the original constraints. A prepared copy is unfinished.

For an edited trial, call `fast_verify` with `session` and `attempt` or run `fast-anything verify --session ID --attempt a1 --json`. Rechecking an older trial keeps the current ceilings. The session’s primary goal governs a multi-goal comparison. Otherwise, check the original trial’s goal and the current allowance for that goal. For a changed resource allowance provide both, for example `{"goal":"memory","slowdown":0.02}`. MCP `gain:0.05` corresponds to CLI `--gain 5`. Changes can invalidate earlier winners. Preserve the user's thresholds.

## Audit behavior

Read `outcome`, `result.status`, `result.reason` and the evidence level. Compare planned checks with `result.checks`. When `result.testCounts` is available, check that the same summary format was recognized and the number of passing tests did not fall. Counts alone cannot prove identical coverage. For a reviewed plan, match `result.suite.planHash` to `reviewPlan.planHash` and check the status of each required step. Report unavailable checks and failures. Review `scan.stdoutChecks` for mismatches, `scan.stdoutPolicy` for exclusions and `result.observed` for actual stdout handling, declared files and state checks. Never widen exclusions to obtain a pass.

- **Whole workload.** Review the baseline, outputs, declared state, tests, memory and timing. Explain the limits of coverage for individual calls and outside writes.
- **Adapter replay.** Check `result.replay.adapter`. Function replay compares return values and argument mutations. Command replay compares stdout for each input. Report provided, recorded, generated and skipped cases separately. These adapters lack a write trace.
- **Integrated replay.** Review held-out cases, skipped calls, observed writes and planted faults. Inspect each `result.replay.targets` entry for the source, runtime and counts. Check `counts.witnessMix` and `counts.mutations` where present. A surviving fault signals a possible coverage gap. Inconclusive evidence can reflect a timeout or setup failure.

Use `fast_status` with `action:"diff"`, session and attempt to inspect the actual patch. Look for untested behavior, removed work or a changed contract. For a regrouped NumPy matrix chain exercise the guarded integer path and original-order fallback, including incompatible shapes. For a port verify that the compiled code runs and test its fallback.

## Audit measurements

Read `fast_report` for the session's raw samples, 95% interval and original-versus-original noise. Use `action:"studio"` for an offline overview of multiple sessions. Inspect `previous` for earlier verification outcomes. A close first timing may be extended once. `timing.extendedFrom` gives the initial run count. For continuing noise collect more observations on a quiet machine.

- For `memory`, `cpu`, `gpu` or `vram`, compare the selected `result.timing.resources` entry and elapsed time against `maxSlowdown`. A before/after resource ratio above one means lower use. A missing counter is unknown.
- Check every requested ceiling on time, memory, CPU, GPU, VRAM and I/O in `result.timing.limits`. Require a pass for all measured runs. A median cannot certify a cap.
- For eligible trials with 3–21 runs per side, `timing.recheck` recalculates time and selected resource thresholds from the same observations using an exact median bootstrap. GPU time includes the sampling window. A missing recheck is unknown. A false `agrees` warrants fresh evidence. Agreement alone cannot establish behavior.

For multiple goals, inspect `decision.measurements` and `tradeoffs.frontier`. Explain missing readings and possible trade-offs. A combined score ranks qualifying trials and cannot be expressed as a percentage saved. A passing primary trial without a `winner` cannot be applied.

For a full JSON response the Fast Anything package includes `node scripts/qa/recount.mjs result.json` to independently check medians, resource thresholds and every-run limits.

Report the measured before and after values, checks, limitations, session ID and current eligible `winner`. Distinguish an inconclusive trial from a rejected one. A review request ends with the findings.

## Deliver within the user's request

For authorized delivery, confirm the current verified winner matches the reviewed patch. Call `fast_apply` with that session. Rebuild emitted TypeScript or custom ports as specified, then recheck the application. For an authorized rollback use `fast_undo` with the same session ID. If source drift is detected, preserve later user edits and explain the conflict.
