---
name: eval-builder
description: Build code review evals from past bugs in git history to score any code review harness, tool, or result (Recall & Noise) and tune review rules without overfitting.
disable-model-invocation: true
---

# Code Review Eval Builder

Evaluate **any code review harness, tool, or review output**—`REVIEW.md` / Copilot instructions, custom `.github/agents/*.agent.md` reviewers, review skills, multi-agent pipelines, CLI scripts, static analyzers (SARIF), hosted PR reviews, or pasted markdown/JSON results—against your repository's real past bugs and healthy PRs. Adapted from Anthropic's `/eval-builder` workflow and generalized for any review target.

**Safety & cost gates:**
- **Do not create or edit repository files** (`dataset.json`, `REVIEW.md`, instructions, or harness files) until the user confirms the cases or proposed diff.
- **Confirm before running an eval batch:** State the target harness/result source, review count (`cases × trials`, default `3` for stochastic LLM reviewers or `1` for pre-recorded/deterministic outputs), and any AI Credit / API cost—wait for user approval before starting.
- **No future spoilers:** During live replay, expose **only** the historical change at `head_sha`—via `export-diff <case_id>` (diff-only) or `checkout-snapshot <case_id> --init-clean-git` (full repo at `head_sha` with a sanitized 2-commit `base -> head` git repo and zero future history). Never expose later fix/revert commits, PR comments, issue trackers, or `dataset.json` expected findings during review.
- **Keep holdout sealed:** Once the dataset reaches 20 bug PRs, ~1/3 is locked into `holdout`. Never inspect per-case holdout details while tuning rules or harnesses—use aggregate holdout totals only as a final generalization check.

All dataset management, git mining, spoiler-free snapshots, format normalization, majority-vote scoring, holdout sealing, and statistical comparisons are handled by the zero-dependency script `<scripts>/eval-builder.py` (typically `.github/skills/eval-builder/scripts/eval-builder.py` or `skills/eval-builder/scripts/eval-builder.py`).

## Step 0: Check Mode & Prerequisites
1. Inspect current state (pass `--watch` if tracking custom harness files such as `.github/agents/*.agent.md` or a review script):
   ```bash
   python3 <scripts>/eval-builder.py status
   ```
   This detects `.github/code-review/eval/` (or `.claude/code-review/eval/`), checks for a shallow clone, reports counts and holdout state, and hashes active review instructions plus any configured `watch_paths`.
2. If `is_shallow_clone` is `true`, warn the user and recommend `git fetch --unshallow` before mining past bugs.
3. Route by request and state:
   - If the user passed `classifier <name>` (e.g., `/eval-builder classifier change_risk`), follow **Classifier Mode**.
   - If no dataset exists yet (or the user asks to **build / grow** the test set), follow **Phase 1**.
   - If the user already has **existing review results** (SARIF, GitHub PR comments JSON, generic JSON, or pasted markdown/text) to score, follow **Phase 2B (Score Any Existing Review Result)**.
   - Otherwise, run a live harness replay (**Phase 2A**) or compare/tune (**Phase 3**).

## Phase 1: Build or Grow the Test Set
1. Ask whether the user wants to point at specific incident PRs/issues/commits, or mine git history alone.
2. Run the read-only git miner (default `--limit 3` on a first run; raise `--limit` when growing):
   ```bash
   python3 <scripts>/eval-builder.py mine --limit 3
   ```
3. Inspect candidate diffs (`git show <fix_sha>` and `git diff <base_sha>..<head_sha>`) to verify each bug and write a crisp finding description. Pair bug PRs with similar healthy PRs (comparable file area and diff size, with no known bug).
4. Ask the user to **confirm every case**—a revert is not always a bug, and a healthy PR may contain an undetected bug.
5. After user approval, initialize the eval folder (optionally registering `--watch` paths for custom agents, skills, or harness scripts) and add each confirmed case:
   ```bash
   python3 <scripts>/eval-builder.py init --watch ".github/agents/*.agent.md"
   python3 <scripts>/eval-builder.py add-case \
     --id pr-142 --kind bug --base-sha <base> --head-sha <head> --fix-sha <fix> \
     --title "<short title>" --finding "<file>::<concise bug description>"
   python3 <scripts>/eval-builder.py add-case \
     --id pr-148 --kind healthy --base-sha <base> --head-sha <head> --title "<short title>"
   ```
   Remind the user they can commit `.github/code-review/eval/` to share the test set with their team.

## Phase 2A: Replay Any Code Review Harness
1. Confirm the run plan with the user: target harness name (`--harness`), watched files (`--watch`), cases, trials per case (default `3` for LLM reviewers; `1` for deterministic tools), and model.
2. For each `(case_id, trial)` (use isolated subagents/processes so trials never bleed context):
   - **Diff-only reviewer:** Run `eval-builder.py export-diff <case_id>` and pass only the diff plus active review rules/prompts.
   - **Full-repo / agentic / CLI harness** (custom review agent, Copilot CLI `/review`, multi-agent orchestrator, static analyzer): Materialize a spoiler-free snapshot first:
     ```bash
     python3 <scripts>/eval-builder.py checkout-snapshot <case_id> --init-clean-git
     ```
     Point the harness at the returned `repo_dir` (which has the exact files at `head_sha` and a clean 2-commit `base -> head` git history with zero future commits) or `diff_path`. Clean up temporary snapshot directories when finished.
3. Convert raw outputs (if not already canonical JSON) using `normalize-results` (Phase 2B), grade comments against known `findings` IDs in a **separate grading pass** (never inside the reviewer pass), and record the run:
   ```bash
   python3 <scripts>/eval-builder.py record-run \
     --label baseline-1 --harness "<harness-name>" --model "<model-or-tool-version>" \
     --trials 3 --input <trials.json>
   ```
   (Pass `--important-severities "error,warning,p0,p1"` if the harness uses a custom severity scale; by default `important, critical, high, blocker, error, p0, p1, must-fix, major, severe` normalize to `important`, and everything else to `nit` or `info`.)

## Phase 2B: Score Any Existing Code Review Result
When the user supplies an existing review output—pasted Markdown/text, GitHub PR comments (`gh api repos/<o>/<r>/pulls/<n>/comments`), SARIF 2.1.0, or any JSON array/object of findings:
1. Normalize each review output into a canonical trial object (`--format auto|json|sarif|gh-pr|markdown`):
   ```bash
   python3 <scripts>/eval-builder.py normalize-results \
     --case-id pr-142 --trial 1 --format auto --input <review-output>
   ```
2. Grade each normalized comment against the case's known `findings` IDs (`matched_finding_ids`) in a separate grading pass (verifying file/behavior match, not surface keywords).
3. Save and score with `record-run` (omit `--trials` to auto-infer `1` for single-shot reviews or `K` for multi-trial runs; `--model` is optional when evaluating hosted/non-LLM tools):
   ```bash
   python3 <scripts>/eval-builder.py record-run \
     --label pr-import-1 --harness "<tool-or-reviewer-name>" --input <graded-trials.json>
   ```

## Interpreting Scores (Recall & Noise)
Always present both metrics together:
- **Recall:** `X of Y findings caught` — a known bug counts as caught **only** when strictly more than half of its PR's trials (`> trials/2`: `1/1` for single-shot imports, `≥ 2/3` for 3-trial runs) flag it as **`important`**. Flagging a real bug only as a `nit` counts as a miss.
- **Noise:** `N comments per review of a healthy PR, M of them important` — excludes comments the user explicitly labels as real bugs via `list-healthy-important <run_id>` + `label-real-bug <case_id> --summary "<text>"`.

## Phase 3: Baseline Spread, Tuning & Harness A/B Comparison
1. **Grow before trusting decisions:** Aim for **at least 20 bug PRs and ~20 healthy PRs** before trusting rule or harness comparisons (at 20 bug PRs, ~1/3 locks into the sealed `holdout` split).
2. **Measure baseline spread:** For stochastic LLM reviewers, run the baseline **twice unchanged** (`baseline-1` and `baseline-2`) to measure natural variance before judging edits.
3. **Iterate on one change at a time** (Wait for user approval before editing repo files):
   - **Instruction tuning (`REVIEW.md`, `.github/copilot-instructions.md`, `.github/instructions/*.instructions.md`):** Add one concrete rule naming the **code pattern**, **what to check**, and **severity** (`Important` vs `Nit`).
   - **Harness / agent / model changes:** Edit one prompt, toolset, confidence threshold, or multi-agent stage—or compare **Harness A vs. Harness B** / **Model A vs. Model B** on the exact same dataset.
4. **Compare runs statistically:**
   ```bash
   python3 <scripts>/eval-builder.py compare <baseline-1> <candidate> \
     --split tune --baseline-pair <baseline-2>
   ```
   Report:
   - Recall delta, Noise delta, exact McNemar/sign p-values, baseline-spread check (`more_than_chance`), and recommendation (`keep`, `revert`, `inconclusive`, or `grow_dataset`).
   - **Which healthy-PR comments disappeared** when noise dropped—confirm no real bugs were silently hidden.
   - Once a rule or harness change wins on `tune` (and the dataset has ≥ 20 bug PRs), run one final check on aggregate `holdout` scores (`--split holdout`).

## Classifier Mode (`/eval-builder classifier <name>`)
To evaluate a PR approval or risk classifier (criteria or ordinal labels such as `low` / `medium` / `high` or `approve` / `needs-human`):
1. Add labeled past PRs with `add-case --kind classifier --classifier-name <name> --expected-label <label>`.
2. After user approval, replay 3 times per PR on spoiler-free diffs/snapshots and save `predicted_label` via `record-run`.
3. Report majority-vote accuracy (`Right X of Y answers (Z%)`) and wrong cases (`case_id (predicted, expected = ...)`).

## Practical Caveats
- **Local replay vs. hosted services:** Hosted reviewers (GitHub Copilot Code Review, Claude Code Review, third-party PR bots) run their own pipelines and tool budgets, so local replay is a proxy unless you import the hosted service's own outputs via `normalize-results`.
- **Diff review ≠ runtime verification:** Code review evals test static defect detection; pair them with automated tests or runtime/browser checks for bugs that only surface when executing the app.
