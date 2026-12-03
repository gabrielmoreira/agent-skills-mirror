---
name: kortix-evals
description: "Load before changing agents, prompts, skills, tools, or models, or to write graders, run Harbor tasks, benchmark, and compare scores."
metadata:
  kortix-feature-flag: evals
---

<skill name="kortix-evals">

<overview>
An eval says whether an agent does the job, with a number. Build agents
against evals the way you build code against tests: write the tasks first,
measure, change one thing, measure again. A change that does not raise the
score, or that lowers it on any task, does not ship.

Kortix runs the **Harbor task format** unchanged
(https://harborframework.com/docs/tasks). Names:

| Term | Meaning |
| --- | --- |
| task | a folder: `instruction.md`, `task.toml`, `environment/`, `tests/test.sh`, optional `solution/solve.sh` |
| verifier | `tests/test.sh`. It runs after the agent stops and writes the reward |
| reward | `/logs/verifier/reward.txt` (one number) or `/logs/verifier/reward.json` (named numbers, 0 to 1) |
| trial | one agent's attempt at one task, in its own session and sandbox |
| job | tasks × agents × attempts, run at one commit |
| suite | a job config under `evals:` in kortix.yaml |
| pass | every reward of a trial is 1 or more |
| pass@1 | the share of tasks passed on the first attempt: the headline score |

The tests reach the sandbox only after the agent stops, so the agent never
sees them. Results are in Files under `/Evals/<job>/`, in Harbor's `jobs/`
layout, and in the web app under Customize → Evals: Overview (the
leaderboard), Datasets, Tasks and Jobs. Jobs → select two → Compare shows the
same table `kortix evals compare` prints.
</overview>

<loop>
1. Write 5–20 tasks covering real uses, failures and hard cases; add one per
   bug. Verify end state, not claimed success. Push tasks and measure before
   merging with `run --path <dir> --ref <branch> --agent <name>`.
2. Prove tasks: `run <suite> --agent oracle --agent nop --wait` must score
   oracle 1, nop 0 on every task. Otherwise fix the task.
3. Baseline: `run <suite> --attempts 3 --wait`; retain its job id.
4. Inspect failures with `show <job>` and `trial <job> <trial> --file
   verifier/test-stdout.txt`. `agent/session-log.json` (under `steps/<step>/agent/`
   for multi-step tasks) preserves actions after workspace teardown.
5. Change one prompt, skill, tool or model, rerun unchanged tasks with 3+
   attempts, then `compare <baseline> <candidate>` task by task.
6. Keep only a higher pass@1 with no task regression. Commit suite, job ids
   and before/after score; land through `kortix-system`'s CR procedure.

Never leak tests into the agent's prompt/skills or tune to task wording.
Keep held-out tasks for the final check. Setup/model outages are errors, not
behavioral scores; do not call an unmeasured change better.
</loop>

<tasks>
Write a task:

```bash
kortix evals init            # writes evals/tasks/hello-world and prints the suite
```

```text
evals/tasks/<task>/
├── instruction.md        the prompt. Name absolute paths and the exact output format
├── task.toml             [agent] timeout_sec, [verifier] timeout_sec, [environment]
├── environment/          optional: a Dockerfile, or [environment] docker_image
├── tests/test.sh         the verifier: check the end state, write the reward
├── tests/.harborignore   optional: files of tests/ the sandbox never gets
└── solution/solve.sh     the reference solution (oracle runs it)
```

```toml
# task.toml
[agent]
timeout_sec = 600.0

[verifier]
timeout_sec = 120.0
environment_mode = "shared"     # Kortix runs the verifier in the trial's sandbox

[verifier.env]
EXPECTED_ROWS = "42"

[environment]
docker_image = "python:3.12-slim-bookworm"   # optional: the task's own image (Debian family)
```

A task without `docker_image` or a Dockerfile runs in the agent's own
sandbox. A task with one gets a sandbox template built from it once; later
trials reuse it. A Dockerfile builds without a build context: `COPY` or `ADD`
of a local file cannot build (`COPY --from=` and `ADD <url>` can). Making a
template needs `project.sandbox.write` from whoever starts the job.

Kortix runs these Harbor task features as Harbor does:
- `[environment.healthcheck]`: checked before the agent starts; a failure is
  `HealthcheckError`.
- `artifacts = [...]` and `/logs/artifacts/`: collected after the agent into
  the trial's `artifacts/` folder, symlinks out of the tree and setuid bits removed.
- A separate verifier (`[verifier] environment_mode = "separate"`,
  `[verifier.environment]`, or `tests/Dockerfile`): the tests run in a fresh
  sandbox that gets only the artifacts, never the agent's filesystem.
- `.harborignore` in `tests/` and `solution/`.

Multi-step tasks use `[[steps]]`, continuing the same session; each step has
its own instruction, setup, verifier and solution. Use `[metadata.kortix]
workspace = "fresh"` for workspace-state tests. Fresh trials get isolated
accounts/projects; provider credentials are not automatically copied.

Unsupported tasks fail with a reason: docker-compose environments, a restricted network
(`network_mode = "no-network"`/`allowlist`, `allow_internet = false`: Kortix
cannot enforce it, so the score would not be comparable), `mcp_servers`,
Windows, GPUs. `kortix evals tasks <suite>` names each unsupported task and why.
</tasks>

<graders>
`tests/test.sh` is any program that writes a reward. Pick the grader by what
"done" means:

| Kind | How | Use for |
| --- | --- | --- |
| deterministic | run the code, query the file, compare output | coding, data, files, anything with one right end state |
| reference | compare with an expected answer kept in `tests/` | extraction, numbers, "the answer is X" |
| model judge | `kortix evals judge` scores against named criteria | writing, research, summaries, tone |
| agent judge | a Kortix session inspects the result, then writes the score | open work that needs investigation to judge |

Deterministic, with partial credit:

```bash
#!/bin/bash
mkdir -p /logs/verifier
passed=0; total=3
[ "$(printf '1 2 3' | bash /app/sum.sh)" = 6 ] && passed=$((passed+1))
[ "$(printf '' | bash /app/sum.sh)" = 0 ] && passed=$((passed+1))
[ "$(printf -- '-1 1' | bash /app/sum.sh)" = 0 ] && passed=$((passed+1))
echo "{\"correctness\": $(awk "BEGIN{print $passed/$total}")}" > /logs/verifier/reward.json
```

Model judge, combined with a code check. The judge merges its scores into
`reward.json`, and its reasoning lands in the trial's `test-stdout.txt`:

```bash
#!/bin/bash
mkdir -p /logs/verifier
exists=0; [ -s /workspace/report.md ] && exists=1
echo "{\"exists\": $exists}" > /logs/verifier/reward.json
kortix evals judge \
  --criterion accurate="Every number in the report matches /tests/facts.json." \
  --criterion complete="The report covers revenue, churn and the three largest accounts." \
  --criterion concise="The report is under 400 words." \
  --input /workspace/report.md --input /tests/facts.json
```

Pin the judge model (`--model <id>`, or `KORTIX_EVAL_JUDGE_MODEL` in
`[verifier.env]`): scores from two judge models do not compare. Judge one
property per criterion, say what earns 1.0, and run 3 attempts or more.

Workspace-state graders must isolate trials (`workspace = "fresh"`) or check
only this session's changes. Session-log checks read tool inputs, not outputs
that may quote help. Clean up created state after grading.

Never write a 0 when the judge fails (`|| echo '{"accurate": 0}' > …`). A
missing CLI or a model outage then reads as a worse agent. Let the verifier
fail instead: `… --input <file> || { rm -f /logs/verifier/reward.json; exit 1; }`.
With no reward the trial counts as an error, not as a score. A judge also
grades from what it knows: when a fact can change (a version, a price, a
date), tell it not to rule on whether the fact is current.

Agent judge: start a session of a judge agent from the verifier with `kortix
sessions`, give it the result and the rubric, and have it write the scores to
a file the verifier copies into `reward.json`.

Rules for every grader:
- Check the end state the instruction asks for, at the path it names.
- Never let the reward depend on the agent's own claim ("I did it").
- Write the reward on every path, including failure: no reward file is an
  error (`RewardFileNotFoundError`), not a 0.
- Print what you checked: the output is the only explanation of a score.
</graders>

<suites>
```yaml
# kortix.yaml
evals:
  smoke:                         # proves the tasks: oracle 1, nop 0
    tasks: evals/tasks
    agents: [oracle, nop]
  worker:
    tasks: evals/tasks
    agents:
      - name: worker
      - name: worker
        model_name: <provider/model>   # the same agent on another model
    n_attempts: 3
    n_concurrent_trials: 4
  my-kortix:                      # a built-in dataset Kortix ships
    datasets: [{ name: kortix/my-kortix }]
    agents: [mykortix]
  terminal-bench:
    datasets:
      - name: terminal-bench/terminal-bench-2-1   # a Harbor Hub dataset: org/name
        version: "6"                              # a tag, a revision, or sha256:<digest>
        n_tasks: 10
    agents: [worker]
  nightly:
    config: evals/nightly.yaml        # a Harbor job config file, read as is
```

The fields are Harbor's job config fields: `tasks`, `datasets`, `agents`
(`name`, `model_name`, `override_timeout_sec`), `n_attempts`,
`n_concurrent_trials`, `timeout_multiplier`, `retry.max_retries`,
`override_error_policy`, `metrics` (`mean`, `sum`, `min`, `max`). An agent is
an agent of kortix.yaml, `oracle` or `nop`. `kortix evals datasets` lists the
Harbor Hub (`org/name`, the datasets of hub.harborframework.com) and the
legacy Harbor registry (`terminal-bench@2.0`). A job pins every Hub task to
its content hash, so a re-run runs the same tasks.
</suites>

<scoring>
- A reward counts unless an error marks it invalid. Errors follow Harbor's
  policy: an agent timeout or crash is graded and counts; a sandbox failure
  is retried and never scored; a model API error is graded but does not
  count; a verifier that writes no reward is an error.
- The default metric is the mean per reward key; a trial without a key
  counts 0 for it.
- pass@k is Harbor's unbiased estimate, `1 − C(n−c, k) / C(n, k)` per task
  (n attempts, c passed), averaged over tasks. It exists only when every
  reward value is 0 or 1 (all keys must pass); a graded task reports its mean instead.
  Report pass@1; pass@3 shows what more attempts would buy.
- Each score carries a 95% interval (`± x`). Two scores whose intervals
  overlap are not a clear change: add tasks or attempts before you call it.
- A job's numbers are only comparable with a job of the same suite, at a
  commit whose tasks did not change, with the same judge model.
- Two jobs compare only from the same starting state. A task that changes
  the workspace (a connector, a trigger, an invite, a feature flag) leaves the
  next job less to do. Run each variant, and each model, in its own fresh
  workspace, or undo the changes between runs.
- A mixed result (one model better, one worse, or a gain inside the ± interval)
  is not a decision: run the same job again before you keep or drop the change.
  A rule the change targets is measured on its own criterion, across every
  attempt, not only on the task's pass/fail.
</scoring>

<commands>
| Command | Does |
| --- | --- |
| `kortix evals init` | write a first task and print a suite |
| `kortix evals suites` | the suites of kortix.yaml, each with its last score |
| `kortix evals tasks <suite>` | the tasks a suite selects, and what cannot run |
| `kortix evals datasets` | the built-in datasets (`kortix/…`), the Harbor Hub and the legacy registry |
| `kortix evals tasks --dataset <name>[@<version>]` | the tasks of a dataset |
| `kortix evals run <suite> [--agent <name>[@<model>]] [--attempts <n>] [--task <glob>] [--wait]` | start a job |
| `kortix evals run --path <dir> --agent <name> [--ref <branch\|sha>]` | start a job on the tasks under a path, without a suite; `--ref` reads them from a branch, so tasks run before a merge |
| `kortix evals run --dataset <name>[@<version>] --agent <name> [--task <glob>]` | start a job on a dataset, without a suite |
| `kortix evals jobs` / `show <job>` / `watch <job>` | read jobs and scores |
| `kortix evals trial <job> <trial> [--file <path>]` | one trial and its files |
| `kortix evals compare <job_a> <job_b>` | task by task: better, worse, same |
| `kortix evals rerun <job> --failed` | run the failed trials again |
| `kortix evals cancel <job>` / `rm <job>` | stop or delete a job |
| `kortix evals trial retry\|cancel <job> <trial>` | run one ended trial again, or stop one |
| `kortix evals judge --criterion <name>="<…>" --input <file>` | score open-ended work in a verifier |

Every command takes `--json`. Each trial is a full session and costs what a
session costs: start with few tasks and few attempts.
</commands>

</skill>
