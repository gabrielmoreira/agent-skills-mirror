# copilot-skill-creator

Write a GitHub Copilot skill, then find out whether Copilot really picks it up and whether it helps.

[Website](https://angelosp.github.io/skill-forge/) · [First-skill setup guide](https://github.com/AngelosP/skill-forge/blob/main/docs/RUN.md) · [v1.2.0 release](https://github.com/AngelosP/skill-forge/releases/tag/v1.2.0) · [Source](https://github.com/AngelosP/skill-forge)

`skillforge` runs a skill in disposable Copilot sessions, reads whether the runtime **actually invoked it** from the runtime's own `skill.invoked` event, and grades the files each run produced with deterministic checks, plus optional rubric criteria that a separate model session judges. It is built on the official [`@github/copilot-sdk`](https://github.com/github/copilot-sdk) in TypeScript. It needs Copilot but no Claude or Anthropic service. It is inspired by Anthropic's [skill-creator](https://github.com/anthropics/claude-plugins-official/tree/a2e251d9b97b909bf728b3e84fc8d17e6aba0063/plugins/skill-creator) but is a separate implementation. One module adapts code from its benchmark aggregator, under the same Apache-2.0 license; [NOTICE.md](NOTICE.md) names it. No other code or assets from it are included.

**Where this stands.** The [release-notes example](examples/release-notes/README.md) went from a description through `create` and `eval generate` to live benchmarks. `edit` revised a copy in a live session. The description optimizer and the improvement loop each ran live once; later, small [execution](docs/evaluation-methodology.md#a-version-comparison) and [trigger](docs/evaluation-methodology.md#a-live-trigger-comparison) benchmarks compared an edit with its previous version. Rubric grading, blind preference and a full forced-activation evaluation have offline coverage, not live model results.

New runs have a review page that exports `feedback.json`. `compare` puts two benchmarks side by side; `package` and `install` share a skill and put it where Copilot finds it. These steps start no model sessions; `improve --feedback` does. The [roadmap](#roadmap) distinguishes implemented features from live checks.

**Latest comparison: qualified BETTER over 31 of 32 tasks; execution status remains incomplete.** The [2026-12-05 result](https://github.com/AngelosP/skill-forge/blob/main/tests/benchmarks/creator-comparison/look-alikes-results-20261205/RESULTS.md) met its unchanged decision rule, which requires at least 24 complete tasks. An interrupted correctness trial excluded one task. Pooled counts over the 31 complete tasks were:

| Measure | Skillforge | Archived Anthropic skill-creator drafts |
| --- | --- | --- |
| Mistaken loads on look-alike requests | 3/1,116 (0.3%) | 68/1,115 (6.1%) |
| Loads on matching requests | 717/743 (96.5%) | 709/744 (95.3%) |
| Correct output | 90/93 | 90/93 |

Both creators' skills were tested **in Copilot**, not Copilot versus Claude. The study wrote 96 new Skillforge drafts with `claude-sonnet-5.5` and reused 96 archived Anthropic drafts on earlier briefs, with newly sealed requests. Copilot `claude-haiku-5.5` used both sets. Loads above follow the first-tool rule; the verdict uses equally weighted task differences, not the pooled rates. This is evidence about instructions-only first drafts with one skill offered, not general superiority, multi-skill selection or improvement loops. The [earlier NOT WORSE result and all study limits](https://github.com/AngelosP/skill-forge/blob/main/docs/BENCHMARKS.md) remain separate records.

## Two questions, kept apart

A skill fails in one of two ways: the model never reaches for it, or it uses it and gets the work wrong. The fixes differ, so two commands answer two questions and nothing merges them into one score.

| Command | Question | Evidence |
| --- | --- | --- |
| `trigger test` | Does Copilot choose the skill on its own for the prompts it should handle, and leave it alone for near-misses? | The runtime's `skill.invoked` events |
| `eval run` | When the skill is available, is the task done correctly, and better than without it or with the previous version? | Checks on each arm's output, including any optional model-graded rubric criteria. A blind comparison can also report a preference; it does not change the grades. |

Activation never comes from a model's opinion. Optional `rubric` criteria use model estimates ([how they are graded](docs/evaluation-methodology.md#rubric-criteria-are-model-estimates)). Optional [taste checks](docs/cli.md#taste-checks) judge final-answer style, with either saved human verdicts or an AI judge verified by a current certainty check; unknown taste stays ungraded. With `eval run --blind-compare` a model also reports a preference that never changes pass/fail ([how](docs/evaluation-methodology.md#blind-comparison-is-a-preference-not-a-grade)). A contaminated trial, or one whose run did not finish, is invalid and excluded from rates; the exception and remaining rules are in [the methodology](docs/evaluation-methodology.md#is-the-trial-valid).

## Prerequisites

- **Windows with PowerShell.** Everything here was run on Windows with Windows PowerShell 5.1. Other platforms are untested.
- **Node.js 26 is recommended.** The supported range is `^22.18.0 || ^24.0.0 || >=26.0.0`, which runs the TypeScript source directly. The offline tests and the build pass on Node 22.23.5, 24.22.3 and 26.13.1; the live runs used Node 26 only. `skillforge doctor` checks the range.
- **GitHub Copilot access.** Install the GitHub CLI and sign in with `gh auth login` using an account with Copilot access, or set a token in `SKILLFORGE_GITHUB_TOKEN`, `COPILOT_GITHUB_TOKEN`, `GH_TOKEN` or `GITHUB_TOKEN` ([details](docs/cli.md#environment-variables)).
- **VS Code with Copilot chat**, if you choose the chat workflow rather than the CLI.
- Install dependencies with `npm ci --ignore-scripts`. npm may warn that `koffi` has an install script that was not run. `koffi` is a native dependency of the SDK that only its in-process transport loads, and `skillforge` always uses the stdio transport. Everything here was run with the script skipped ([details](docs/sdk-compatibility.md#35-environment)).

No Docker, WSL, Python, Claude installation or Anthropic account is needed.

## Quick start

Download the [v1.2.0 source ZIP](https://github.com/AngelosP/skill-forge/archive/refs/tags/v1.2.0.zip), extract it, and open PowerShell in its `tools\copilot-skill-creator` folder. There is no `package.json` at the repository root. Run these one at a time, stopping if any fails:

```powershell
npm ci --ignore-scripts
npm run skillforge -- doctor
npm run skillforge -- create 'Turn meeting notes into action-items.md: one checklist item per action, with its owner and due date. Include only actions supported by the notes. Mark missing owners or dates as Not specified; do not invent information.' --out .\.skillforge\drafts\meeting-actions --no-interview --model claude-sonnet-5.5 --dry-run
```

`doctor` checks Node, the SDK and runtime versions, sign-in, the default model, isolation and writable folders; it sends no prompt. The creation command **only previews** at most three model sessions (one draft and up to two repairs), sends no prompt and writes no draft. After approving the plan and spending, run that command without `--dry-run` to create the skill. A successful run prints the draft's location and assumptions. Creating the skill does not yet process meeting notes or install it for Copilot.

The example explicitly chooses the latest study's author model, `claude-sonnet-5.5`; the cheaper CLI default remains `claude-haiku-4.5`. The study's evaluator was `claude-haiku-5.5`. This onboarding example is not a reproduction of the sealed study.

**Review and test before installing.** Read `SKILL.md` and the assumptions, preview and approve test generation, review the model-written cases, then preview and approve the skill-choice and output tests separately. The [first-skill guide](https://github.com/AngelosP/skill-forge/blob/main/docs/RUN.md#create-your-first-skill) has a copyable chat prompt and explains the whole path. For a CLI-created draft, replace `C:\Projects\my-project` with your actual project's full path and preview its destination:

```powershell
npm run skillforge -- install .\.skillforge\drafts\meeting-actions --project 'C:\Projects\my-project'
```

Only add `--apply` after approving that copy. Or explicitly choose `--scope personal` instead of `--project` to make the skill available in all projects. Without a destination, `install` uses the nearest `.git` folder or the current folder, so a clone and a source ZIP can install into different, unintended places. Start a new chat after installing.

These npm examples run from source. An extracted compiled `.tgz` has a different layout; use the [compiled-package instructions](docs/development.md#making-a-release), not `npm run skillforge`.

### Try the included example

The included `stock-level-report` skill already has a test suite. From the same source folder, these checks are free:

```powershell
npm run skillforge -- validate examples\stock-level-report\skills\stock-level-report
npm run skillforge -- eval run examples\stock-level-report\skills\stock-level-report --repeats 1 --dry-run
```

`validate` checks the skill and its evaluation suite. `--dry-run` prints the plan (two sessions) and stops without starting one. For development, `npm run check` type-checks, lints and runs the offline tests without signing in.

Only if you approve that plan and its premium-request spend, run it for real:

```powershell
npm run skillforge -- eval run examples\stock-level-report\skills\stock-level-report --repeats 1
```

This starts two model sessions, one with the skill and one without, prints a report, and writes `benchmark.md`, `benchmark.json` and `review.html` (one self-contained page that loads nothing, where you can also record your own review of each case as `feedback.json`) beside the trial records in `.skillforge\runs\<benchmark-id>\`. That folder is git-ignored. In the recorded runs every session used 0.33 premium requests and took 6 to 15 seconds.

One repeat is a smoke check: the reports advise three or more before comparing anything, and three is the default. The trigger test of the same skill (8 cases, 24 sessions at the default) is:

```powershell
npm run skillforge -- trigger test examples\stock-level-report\skills\stock-level-report --dry-run
```

Approve this command separately before dropping `--dry-run` to start it. Add `--repeats 1` for a smoke check of 8 sessions.

By default `trigger test` counts the skill if Copilot invokes it at **any time**. Use `--trigger-rule first-tool` to count it only if the first tool call loads the skill. `optimize description` always uses `first-tool`; use that same rule when comparing its numbers with a trigger test.

To check an edit, give `trigger test` the edited skill and point `--baseline` at the original skill folder or a stored snapshot. Each version gets the same prompts in its own sessions: 8 cases × 3 repeats × 2 versions is **48 sessions**, not 24. Check `--dry-run` before spending quota; the default cap is 60. The [comparison options](docs/cli.md#comparing-with-an-earlier-version) also show how to limit the run to selected cases.

## Use it from Copilot chat

The [copilot-skill-creator helper](https://github.com/AngelosP/skill-forge/blob/main/skills/copilot-skill-creator/SKILL.md) lets Copilot drive skillforge for you: ask it to write, test, revise, package or install a skill. Copilot runs the tool through its [launcher](https://github.com/AngelosP/skill-forge/blob/main/skills/copilot-skill-creator/scripts/skillforge.ps1). The helper tells Copilot to put new drafts in `.skillforge\drafts` in your project, show you the draft and its assumptions, and help you review and test it. It tells Copilot to preview every command that starts AI sessions, show the most sessions it can start, and wait for your yes to that command. Before writing anything into a skills folder, Copilot is told to name the exact destination and ask again. This is an instruction to Copilot, not a code-enforced spending lock.

Follow the [source setup and first-chat prompt](https://github.com/AngelosP/skill-forge/blob/main/docs/RUN.md#set-up). The repository's [install.ps1](https://github.com/AngelosP/skill-forge/blob/main/install.ps1) copies the helper into your Copilot home. After `npm ci --ignore-scripts`, set this variable from the **source** `tools\copilot-skill-creator` folder:

```powershell
[Environment]::SetEnvironmentVariable('SKILLFORGE_ROOT', (Get-Location).Path, 'User')
```

Preview the helper copy with `..\..\install.ps1 -WhatIf`, then run `..\..\install.ps1` only when you approve it. Matching files are overwritten; nothing is deleted. Respect your organization's PowerShell script policy rather than bypassing managed controls. Keep the source folder: the installed helper uses it, and an extracted compiled `.tgz` is not valid for `SKILLFORGE_ROOT`. Restart VS Code and your terminal to pick up the variable, then open your actual target project before asking Copilot to create a skill.

`validate` reports one `EXECUTABLE_BUNDLED` warning for that skill, because it bundles the launcher script; `--strict` turns it into exit 3.

## What a real run showed

Against the example skill, [stock-level-report](examples/stock-level-report), with `claude-haiku-4.5` on one Windows machine:

- **`eval run`, 3 repeats (6 sessions).** With the skill, every check passed in 2 of 3 trials (mean score 0.94); without it, in 0 of 3. The skill was invoked in all 3 trials. In the failing trial the report listed its items in the wrong order. A check on the file caught that, although the model's closing message said the report was complete.
- **`trigger test`, 1 repeat (8 sessions).** The skill was invoked for all 4 matching prompts and for none of the 4 near-miss prompts.

These are small counts, and no confidence intervals or significance tests are computed. The example defines a house report format that a model cannot guess, so it demonstrates the mechanics; it does not show that skills help in general. The full account, with the numbers and what they do not show, is in [What the live runs showed](docs/evaluation-methodology.md#what-the-live-runs-showed).

The [release-notes example](examples/release-notes/README.md) goes the whole way from a plain-English description: `create` wrote the skill, `eval generate` its suite, and both benchmarks ran on them, 30 sessions in all, plus a 6-session re-run after the review. Its walkthrough also shows what a review of a generated suite found: two checks that contradicted the skill, and two that passed even when the text they were meant to exclude was there.

The same skill then went through both M3 loops, at 1 repeat each. `optimize description` tried two descriptions in 23 sessions: one did worse on dev and was rejected, the other tied and was rejected, so nothing was placed, and none of the dev or held-out prompts reached the proposer. `improve` was given a copy with two instructions removed by hand, which passed 0 of 3 trials. One improvement session restored them, the revision passed 3 of 3, and it was still picked as often as before; 27 sessions in all. These are single runs on a planted defect, so they show the loops work, not how often they help. See [the SDK compatibility report](docs/sdk-compatibility.md#14-m3-the-optimizer-and-the-improvement-loop-against-the-real-runtime).

## Commands

| Command | Model sessions | What it does |
| --- | --- | --- |
| [`doctor`](docs/cli.md#skillforge-doctor) | No | Checks that this machine can run skillforge. |
| [`create "<description>"`](docs/cli.md#skillforge-create-description) | Yes | Writes a new skill from a plain-English description, repairing it until it validates. |
| [`eval generate <skilldir>`](docs/cli.md#skillforge-eval-generate-skilldir) | Yes | Writes a first evaluation suite, proving each check fails on the untouched input and passes on a reference output. |
| [`validate <skilldir>`](docs/cli.md#skillforge-validate-skilldir) | No | Checks a skill folder and its evaluation suite. |
| [`trigger test <skilldir>`](docs/cli.md#skillforge-trigger-test-skilldir-and-skillforge-eval-run-skilldir) | Yes | Measures whether Copilot picks the skill on its own. With `--baseline`, reports activation separately for the new and previous versions. |
| [`eval run <skilldir>`](docs/cli.md#skillforge-trigger-test-skilldir-and-skillforge-eval-run-skilldir) | Yes | Compares the output with an agent that has no skill, or with [an earlier version](docs/cli.md#comparing-with-an-earlier-version) given by `--baseline`. |
| [`eval certainty <skilldir>`](docs/cli.md#skillforge-eval-certainty-skilldir) | Yes | Checks AI taste judges against held-aside human examples, with repeat-conservative agreement and Wilson95 bounds. |
| [`report <run-dir>`](docs/cli.md#skillforge-report-run-dir) | No | Rebuilds the reports of a finished or interrupted run; with `--anthropic <dir>`, also writes it for Anthropic's benchmark viewer. |
| [`review load <run> --from <verdicts.json>`](docs/cli.md#skillforge-review-load-run) | No | Validates and saves per-output human decisions without changing automatic grades. |
| [`examples add <skill>`](docs/cli.md#skillforge-examples-add-skill) | No | Merges a full examples file (`--from`) or explicitly selected saved review decisions (`--review`); supports `--dry-run`. |
| [`eval import <skilldir>`](docs/cli.md#skillforge-eval-import-skilldir) | No | Turns the `evals.json` and trigger eval set of Anthropic's skill-creator into a suite. |
| [`eval export <skilldir> --out <dir>`](docs/cli.md#skillforge-eval-export-skilldir---out-dir) | No | Writes a suite in Anthropic's formats. |
| [`optimize description <skilldir> --out <folder>`](docs/cli.md#skillforge-optimize-description-skill-folder---out-folder) | Yes | Proposes better descriptions from train results, promotes one only when it beats the best on dev without more false positives, and checks the winner on held-out cases. |
| [`analyze <run-dir>`](docs/cli.md#skillforge-analyze-run-dir) | No | Gives each failing case of a benchmark one cause, from the record alone, and names the command that addresses it. |
| [`improve <skilldir> --out <folder>`](docs/cli.md#skillforge-improve-skill-folder---out-folder) | Yes | Shows a model session only the failing trials, and your review with `--feedback`; keeps its revision only when it passes more checks on the same cases, and places the winner only if it is still picked as the original was. |
| [`compare <before-run> <after-run>`](docs/cli.md#skillforge-compare-before-run-after-run) | No | Puts two benchmarks of the same suite side by side, case by case, comparing only the cases that are the same task in both. |
| [`import <source>`](docs/cli.md#skillforge-import-source) | No | Archives an existing skill as a snapshot and makes a working copy of it. |
| [`edit <skilldir> "<change>"`](docs/cli.md#skillforge-edit-skill-folder-what-to-change) | Yes | Has a model change a copy of a skill, without showing it `evals/`, and repairs only the problems the edit brought in. |
| [`diff <before> <after>`](docs/cli.md#skillforge-diff-before-after) | No | Compares two skill folders file by file, with a unified diff of the text files. |
| [`apply <candidate> --to <skilldir>`](docs/cli.md#skillforge-apply-candidate---to-skilldir) | No | Previews a replacement; with `--apply`, archives the folder first, swaps the candidate in and prints the undo command. |
| [`snapshot create` / `snapshot list`](docs/cli.md#skillforge-snapshot-create-skilldir-and-skillforge-snapshot-list-name) | No | Archives a skill folder; lists the archived copies and verifies them. |
| [`package <skilldir>`](docs/cli.md#skillforge-package-skilldir) | No | Packs a skill into a reproducible zip with a manifest of hashes, leaving out its tests and files that commonly hold secrets. |
| [`install <source>`](docs/cli.md#skillforge-install-source) | No | Installs a skill folder, package or `.skill` file into the project or your Copilot home, after a preview; never replaces a different version without `--replace`, and archives it first. |

Every report answers the same [six questions](docs/evaluation-methodology.md#the-six-questions) one by one: was the skill offered, was it invoked, did it use its own files, did the task get done, how did it compare with the baseline, and did it cause side effects. A trigger comparison measures activation, not whether either version completed the task.

## From a review to an installed skill

The following are the real commands after review and approval. Preview each paid command with `--dry-run` first; approve each separately, and approve each real skills-folder write. Replace the example project path with your target project's full path.

```powershell
# 1. Open review.html in the benchmark folder, judge each case, and click "Download feedback.json".
#    Move the file into the benchmark folder, beside review.html.
npm run skillforge -- improve skills\my-skill --out ..\candidates\my-skill --feedback .skillforge\runs\<id>\feedback.json
# 2. The record of improve holds a benchmark of the original and of each revision; compare two of them.
npm run skillforge -- compare .skillforge\improve\<record>\benchmarks\00-original .skillforge\improve\<record>\benchmarks\01-candidate --out ..\compare\my-skill --open
# 3. Read the change, then write it back. Without --apply, apply only previews.
npm run skillforge -- diff skills\my-skill ..\candidates\my-skill
npm run skillforge -- apply ..\candidates\my-skill --to skills\my-skill --apply
# 4. Package it, and install it where Copilot finds it. Without --apply, install only previews.
npm run skillforge -- package skills\my-skill
npm run skillforge -- install .skillforge\packages\my-skill-<hash>.zip --project 'C:\Projects\my-project' --apply
```

The review is shown to every improvement session, but it never decides anything: a revision is kept only when it passes more checks. A request in the review that no check measures needs a new case in the suite first. With `--project`, `install` puts the skill in that project's `.github\skills\`; `--scope personal` chooses `~\.copilot\skills\` instead. Start a new chat session to use it.

## Cost and safety

- **Every trial is a real Copilot session** and uses your quota. skillforge does not estimate the cost. `--dry-run` shows how many sessions a command would start, and `--max-runs` (default 60) refuses a larger plan.
- **Each trial runs in a throwaway workspace** with the built-in tools `view`, `glob`, `grep`, `create` and `edit`, plus `skill` when a skill is offered. No shell, web or MCP tool is offered, and the permission policy allows writes only inside the workspace. Denied requests are counted and recorded. Before skillforge told the model its working directory, about half the trials had a denied read outside the workspace (14 of 30 in a side-by-side measurement); with it, none of 30 did. A denial does not invalidate a trial, and the report warns about it so you can check whether it changed the result. One thing is not subject to the policy: the runtime does not ask it about its own session folder, inside the throwaway home, so reads and writes there pass unasked. After each trial skillforge checks every file-tool call against the runtime's permission requests. A call that went outside the allowed folders without being asked makes the trial invalid, and a write into the session folder, which is never collected, adds a warning. In the 42 recorded logs, 11 of 141 successful file-tool calls were unasked (8 reads, 3 writes), all in authoring sessions and all inside that folder. See [what a trial can touch](docs/evaluation-methodology.md#what-a-trial-can-touch).
- **This is a permission policy, not an operating-system sandbox**, and a skill that needs to run scripts cannot be evaluated yet. See [What a trial can touch](docs/evaluation-methodology.md#what-a-trial-can-touch).
- **The model is not handed the answer key.** It is offered the skill without its `evals/` folder. A suite kept elsewhere inside the skill folder, a byte-for-byte copy of the suite outside `evals/`, and a fixture that is or contains the suite file or a skill folder are refused ([details](docs/suite-format.md#where-the-suite-file-may-live)).
- **Workspaces are made only in a safe place.** The sandbox root (`--sandbox-root`) must be a folder on a local disk. A network share or device path, a drive root, and your home folder or any folder above it are refused before any session starts ([details](docs/cli.md#skillforge-trigger-test-skilldir-and-skillforge-eval-run-skilldir)).
- **Cleanup is checked, not assumed.** After the runtime check and after every trial the runtime is stopped and the throwaway workspace deleted. If either fails, the command warns on stderr with the folder's real path, lists it as `leftovers` in `--json`, exits 5, and the report raises a `CLEANUP_FAILED` caveat. The trial is still scored. This was tested with simulated failures only. See [Cleanup that did not finish](docs/cli.md#cleanup-that-did-not-finish).
- **Ctrl-C stops cleanly and keeps what was recorded.** A second Ctrl-C quits at once, after stopping the runtimes and deleting the throwaway workspaces, and names any workspace it could not delete. See [Stopping a command](docs/cli.md#stopping-a-command).
- **A results folder holds your prompts, the model's answers and the files it wrote.** Secrets are redacted and local paths replaced on a best-effort basis, and the copies of output files are not touched. The previews in `review.html` show those files with recognizable secrets redacted but local paths left in, and images unchanged. Read a folder, or a page, before sharing it.
- **An existing skill is never changed in place.** `import` and `edit` write a copy elsewhere, and only `apply --apply` replaces a skill folder, after archiving it as a snapshot that the printed undo command restores. `install --apply --replace` does the same for an installed skill. Snapshots record the absolute path they were taken from, so read one before sharing it.
- **A package leaves out the skill's tests and files that commonly hold secrets**, such as `.env` and `*.pem`, by name only: it does not read the files. Read the list `package` prints before you share a package. See [security.md](docs/security.md).
- **The original live SDK checks used** Windows, Node 26.13.1, SDK 1.0.34 (runtime 1.0.112) and `claude-haiku-4.5`; the comparative study above used Sonnet 5.5 for authoring and Haiku 5.5 for evaluation. Node 22 and 24 were checked with the offline tests only, and other platforms remain untested. The SDK version is pinned exactly in [package.json](package.json). The [limitations](docs/evaluation-methodology.md#limitations) and [what has not been checked](docs/sdk-compatibility.md#10-known-limitations) are listed.

## Roadmap

| Milestone | State | Scope |
| --- | --- | --- |
| M0: SDK feasibility spike | Done | A live `skill.invoked` event and a no-skill control, with the exact SDK and runtime behaviour recorded in [sdk-compatibility.md](docs/sdk-compatibility.md). |
| M1: Minimum viable evaluator | Done | `doctor`, `validate`, `trigger test`, `eval run` and `report`; paired with-skill and without-skill runs, deterministic checks, repeats, timeouts and error classification, and console, Markdown, JSON and HTML reports. |
| M2: Authoring and importing | Done | Done: [`create`](docs/cli.md#skillforge-create-description) from a plain-English description, with an optional interview and validator-driven repairs; [`eval generate`](docs/cli.md#skillforge-eval-generate-skilldir) with positive, near-miss and unrelated trigger cases and execution cases whose checks are proven against a reference output (ambiguous prompts are not generated); [`import`](docs/cli.md#skillforge-import-source), [`snapshot create` and `list`](docs/cli.md#skillforge-snapshot-create-skilldir-and-skillforge-snapshot-list-name), [`diff`](docs/cli.md#skillforge-diff-before-after), [`apply`](docs/cli.md#skillforge-apply-candidate---to-skilldir) with an archive and an undo command, and [`edit`](docs/cli.md#skillforge-edit-skill-folder-what-to-change), which keeps `evals/` from the model and repairs only the problems the edit brought in; and [a Copilot skill that drives the tool](#use-it-from-copilot-chat). A [worked example](examples/release-notes/README.md) goes from a description to both benchmarks. |
| M3: Full evaluation and optimizer | Implemented | [`trigger test` and `eval run` with `--baseline`](docs/cli.md#comparing-with-an-earlier-version) compare versions; both have live smoke evidence. [`optimize description` and `improve`](docs/evaluation-methodology.md#how-the-optimizer-and-the-improvement-loop-decide) each ran live once, and `analyze` reads failures offline. [Rubrics](docs/suite-format.md#rubric-criteria-graded-by-a-model) and [blind preferences](docs/cli.md#blind-comparison) have offline coverage only. [Forced injection](docs/cli.md#injecting-the-skill) was checked live without a model request, not in a full live evaluation. [Suite import/export](docs/suite-format.md#anthropics-eval-formats) and [benchmark export](docs/cli.md#exporting-for-anthropics-viewer) translate formats; Anthropic's aggregator and viewer read an exported benchmark. |
| M4: Review, packaging and release | Done | Done: [the review page](docs/cli.md#the-review-page), with previews of each trial's output files and a per-case decision and comment saved as `feedback.json` (offline tests in jsdom, and checked in the VS Code integrated browser); [`improve --feedback`](docs/cli.md#using-a-review), which shows that review to every improvement session (offline tests, and a dry run on a real review; no live run yet); [`compare`](docs/cli.md#skillforge-compare-before-run-after-run) of two benchmarks, case by case, with the change in the skill beside it (offline tests, and run on the M3 records); version diff and rollback stay the command-line `diff` and `apply`, since a page opened from disk cannot change files ([why](docs/sdk-compatibility.md#11-deviations-from-the-brief)); [`package`](docs/cli.md#skillforge-package-skilldir) and [`install`](docs/cli.md#skillforge-install-source), with a preview, conflict refusal, an archive before a replacement, and the locations the runtime was shown to read ([§15.1](docs/sdk-compatibility.md#151-where-the-runtime-finds-an-installed-skill)); [Windows](docs/windows.md), [architecture](docs/architecture.md), [security](docs/security.md) and [development](docs/development.md) docs; a [CI workflow](https://github.com/AngelosP/skill-forge/blob/main/.github/workflows/copilot-skill-creator.yml), which has since run on GitHub and passed, and release packaging; and a [manual smoke test](docs/vscode-smoke-test.md) for VS Code's Agents window, whose command-line steps were run but whose VS Code steps were not. |

The brief lists later, optional work (remote workers, VM-backed sandboxes, a VS Code extension, multi-model matrices) that is out of scope for now.

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/cli.md](docs/cli.md) | Every command and option, exit codes, environment variables, what a run prints, the review page, troubleshooting. |
| [docs/windows.md](docs/windows.md) | Setting up and running skillforge on Windows, step by step, and the Windows behavior to know about. |
| [docs/suite-format.md](docs/suite-format.md) | The evaluation suite (`evals.json`): cases, assertions, fixtures, how to write checks that mean something, and how Anthropic's eval formats map onto it. |
| [docs/evaluation-methodology.md](docs/evaluation-methodology.md) | How a trial is judged, how to read the numbers, how to check a result by hand, the limitations. |
| [docs/architecture.md](docs/architecture.md) | How the parts fit together: the commands, the runtime adapter, the run record and the reports derived from it, the loops, packaging. |
| [docs/security.md](docs/security.md) | What skillforge protects against and what it does not: the permission policy, secrets, paths and links, the review page, packages and installs. |
| [docs/development.md](docs/development.md) | Working on skillforge itself: the tests, the live tests, CI, adding a command, making a release. |
| [docs/vscode-smoke-test.md](docs/vscode-smoke-test.md) | A manual check that VS Code's Agents window finds and uses a skill that skillforge installed. |
| [docs/sdk-compatibility.md](docs/sdk-compatibility.md) | The tested SDK and runtime, what was observed live (the evaluation commands are in [section 12](docs/sdk-compatibility.md#12-m1-the-evaluation-layer-against-the-real-runtime), the authoring commands in [section 13](docs/sdk-compatibility.md#13-m2-authoring-against-the-real-runtime), the M4 commands in [section 15](docs/sdk-compatibility.md#15-m4-review-comparison-packaging-and-installing)), and where this differs from the brief. |
| [Original build brief](https://github.com/AngelosP/skill-forge/blob/main/tools/copilot-skill-creator/COPILOT_SKILL_CREATOR_BUILD_BRIEF.md) | The specification this project is built to; it is a source record, not part of the compiled package. |
| [Security reporting](https://github.com/AngelosP/skill-forge/blob/main/SECURITY.md) | How to report vulnerabilities privately and where to read the security boundaries. |

## Development

```powershell
npm test            # offline suites (unit, integration, end-to-end): no credentials, no network
npm run check       # type-check, lint and the offline suites
npm run build       # compile to dist\
npm run test:live   # live SDK tests: need a sign-in and spend premium requests
```

`npm run test:live -- tests/sdk-smoke/evaluation.test.ts` runs both evaluation commands against the real runtime: four model sessions, about 1.3 premium requests, about a minute. What it pins, and how to read a failure, is in [docs/sdk-compatibility.md](docs/sdk-compatibility.md#9-reproducing-this-report). How the tests are organized, which live tests are free, CI, and making a release are in [docs/development.md](docs/development.md).

```text
src\authoring\  the model sessions that write and edit skills and suites
src\cli\        argument handling and the commands
src\doctor\     the doctor checks
src\evals\      suites, plans, trials, grading, the benchmark summary and comparisons
src\improve\    the improvement loop and the review it can be given
src\interop\    translation to and from the formats of Anthropic's skill-creator
src\optimize\   the description optimizer
src\publish\    packages: what is left out, the manifest, reading a zip of a skill
src\reporting\  the console, Markdown and HTML reports, the review page, and the export for Anthropic's viewer
src\runtime\    the Copilot SDK adapter and the isolation policy
src\schemas\    the run-record, suite, feedback and package schemas
src\skills\     reading, validating, diffing and snapshotting skill folders
src\utils\      shared helpers (hashing, safe file access, redaction, zip)
prompts\        the instructions given to each kind of model session: authoring, repair, grading, comparing, proposing, improving
tests\          unit, integration, end-to-end and live (sdk-smoke) tests
examples\       two example skills with their suites
docs\           the reference documents above
```

## License

This tool is licensed under the [Apache License, Version 2.0](LICENSE), as is the rest of the repository under its [root license](https://github.com/AngelosP/skill-forge/blob/main/LICENSE). [NOTICE.md](NOTICE.md) names the code adapted from Anthropic's skill-creator, which uses the same license, and the licenses of the dependencies npm installs.

## References

- [GitHub Copilot SDK](https://github.com/github/copilot-sdk), the library this tool is built on.
- [VS Code: Agent Skills](https://code.visualstudio.com/docs/agent-customization/agent-skills) and the [Agent Skills specification](https://agentskills.io/specification), for what a skill is and where it lives.
- Anthropic's [skill-creator](https://github.com/anthropics/claude-plugins-official/tree/a2e251d9b97b909bf728b3e84fc8d17e6aba0063/plugins/skill-creator), the feature reference this project was inspired by.
