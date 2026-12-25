---
name: fast-anything
description: Diagnose a slow command, application or local HTTP scenario with Fast Anything. Use to profile a real workload, trace a Git regression or compare likely fixes before editing.
---

# Diagnose a slow workload

## Establish the baseline

- Start at the requested project root. `fast_inspect` discovers configured workloads, scripts, workspaces, scenarios and inferred checks without executing project scripts. Use `{"action":"doctor"}` for missing tools or `{"action":"languages","language":"python"}` for a language's verification support.
- Choose the user's representative command. Run only trusted workloads and checks. A project copy can still reach external services and write data. Use disposable fixtures for jobs with side effects.
- If the task involves a project check plan, preview it with `fast_check` and `{"dryRun":true}`. Inspect `check.results[].config`, the commands and referenced files. Pass `check.planHash` back as `planHash` for a reviewed run. A changed plan requires another preview. The hash covers the plan file alone. Use `only` to select one ID and report its limited scope. Distinguish failures, inconclusive results and errors for each check.
- Run `fast_scan` with one workload selector, such as `{"script":"bench","workspace":"apps/report","compact":true}`, a named `workload` or an `argv` array. The CLI equivalent for a Python command is `fast-anything scan --json -- python app.py`. Record the session ID. For an existing run, use `fast_status` with `{"action":"history"}` and then the selected `session`.

For an initial Python, JavaScript or TypeScript scan, `quick:true` maps only sampled files and skips the argument census. Use a full scan for repeated inputs, dependencies or a port decision. A tiny sample warrants a longer representative workload.

## Trace the measured cost

Read `scan.level` and `scan.callReplay` together. A profile identifies measured functions. A workload-only scan identifies source candidates. Either can include a validated replay target. For required replay, use `calls:true` on a fresh scan. For command replay, supply `inputs` containing stdin cases, an explicit `focus` and `argv`.

Use `fast_status` with `{"action":"context","session":"ID","focus":"src/report.ts::loadCustomers"}`. Omit `focus` for the leading cost or use `attempt` to inspect an earlier target. Check `scan.stdoutChecks` and `scan.stdoutPolicy`. Investigate mismatched output before drawing conclusions. A missing distinct-input count means input diversity is unknown.

- Compare self time, inclusive time, waits and call counts. A slow wrapper may spend most of its time in a callee, database or startup. If samples fall on a module, select a measured named function by `path::function`.
- Follow `opportunity.operation` and architecture suggestions when present. Sampled pairs show calls observed during profiling. Resolved sites show possible paths. Adjacent pairs can come from different invocations and their times overlap. Trace the full operation before attributing repeated work to a particular loop.
- Use `fast_plan` on the saved session to compare experiments. Check the evidence, cautions and proposed validation. Report baseline measurements, likely cause, uncertainty, trade-offs and the next experiment. Stop after the findings for diagnosis alone.

## Choose a narrower comparison

For a trusted local server, use `fast_resources` with `{"action":"service","scenario":"fast-service.json"}`. For resource ceilings, repeated memory growth or built artifacts, use the `fast-resources` workflow. Carry the user's limits through measurements and trials. Every measured run must pass each cap.

For a Git regression, use `fast_guard` with a known good `base`. Set `action` to `investigate` to follow the regression through first-parent history. Both check elapsed time. A `goal` of `memory`, `cpu`, `gpu` or `vram` adds an independent resource check. MCP `growth` and `slowdown` are fractions. CLI `--max-growth 5` and `--max-slowdown 5` each mean 5%.

When an improvement is requested, inspect the saved `objective` and the returned `outcome` and `actions`. Use the structured `tool` and `args` only when the action's effect fits the request. Continue with `fast_optimize` for built-in trials or `fast_prepare` for a custom edit in the returned workspace, then `fast_verify`. Search and verification leave delivery as a separate step.
