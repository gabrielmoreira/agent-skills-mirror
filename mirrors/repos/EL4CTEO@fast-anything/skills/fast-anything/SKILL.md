---
name: fast-anything
description: Diagnose slow projects in any language with Fast Anything V3, including Python, Node, Go, Ruby, C++, Java and Rust. Use for profiling, finding a bottleneck or comparing optimization strategies before editing.
---

# Profile an application

Start from the user's real command and project root. Run `fast_inspect` first to find configured workloads, package scripts, workspaces and inferred checks without executing project code. Use `fast_doctor` to investigate missing tools. Call `fast_scan` with arguments, a named workload or a package script and workspace. For example, pass `{"script":"bench","workspace":"apps/report","compact":true}`. With the CLI, run `fast-anything scan --json -- python app.py` or the project's equivalent. Workloads run local code and can affect external services. Use disposable data for jobs that write.

For a fast first look at Python, JavaScript or TypeScript, pass `quick: true` to `fast_scan`. Call `fast_context` with the session and optional `focus`. Separate sampled callers from possible source dependencies. Read `opportunity.evidence`, `suggestion` and `caution` before choosing an experiment. A quick scan omits argument counts and maps only observed files. Use a full scan for stronger evidence about repeated inputs or project-wide dependencies.

If a value in `scan.stdoutChecks` is false, investigate the differing result before choosing a change. Treat an unavailable distinct-input count as unknown. Review `scan.stdoutPolicy` for configured exclusions.

Read `scan.level`. With `replay`, individual calls can be checked. With `profile`, time is attributed to functions but only complete workload behavior is compared. With `workload`, the files are possible edit locations without measured time attribution. For other runtimes use `--whole`, provide deterministic output and select `--focus path/to/source`. A separate profiler may be supplied as `profileCommand`.

Save the returned session ID. Read `outcome` and `actions`. Each action supplies a tool, arguments and an effect. Check that the selected action matches the user's request. Pass its structured arguments instead of interpreting terminal text. CLI `--compact` provides a shorter JSON response. A profiling request ends with findings. Inspect `fast_plan` using this session. A large inclusive time may come from a callee, a database or startup. Compare self time, call counts, distinct arguments and the evidence attached to each issue. If sampling attributes the work to a module, select a measured named function via `focus` as `path::function`. A tiny sample warrants a longer representative workload.

Report the baseline, the measured cause, the next experiment and its trade-offs. Treat the planner's rankings as hypotheses. For diagnosis alone, stop here. For an optimization request, consider `fast_go` for the measured built-in rewrites or `fast_prepare` for a custom edit. Work only in the returned workspace, then call `fast_verify`. The user can also resume with `fast-anything status --session ID`.
