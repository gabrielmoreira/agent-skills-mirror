---
user-invocable: false
name: fix-failing-pr-checks
description: >-
  Use when a pull request has failing or pending checks and you need to get them passing. Finds the failure, fixes its cause, and checks the full set again after each push. Not for choosing which tests to run locally (run-affected-tests).
license: MIT (see LICENSE)
---

# Fix failing PR checks

Use `gh pr checks` as the source of truth. It includes all PR-attached checks, while `gh run list` only covers GitHub Actions.

## Inspect, fix and check again

1. Resolve the PR for the current branch.
2. Inspect current PR checks before waiting.
3. If checks already failed, diagnose those failures first.
4. If checks are pending, watch with `gh pr checks --watch --fail-fast`.
5. After each push the user or project has authorized, re-check the full PR check set and repeat until green.

## Commands

```bash
# Resolve the active PR
gh pr view --json number,url,headRefName

# Inspect all attached checks
gh pr checks --json name,bucket,state,workflow,link

# Watch pending checks and fail fast
gh pr checks --watch --fail-fast

# GitHub Actions logs, when the failing check links to a GHA run
gh run view <run-id> --log-failed
```

## When no hosted check runner is available

Run the project’s documented local checks for this branch. Read the first failure, fix its cause and rerun the full local check set. Report which checks ran locally and the hosted status separately. A local pass cannot clear a hosted failure.

## Guardrails

- Keep each fix scoped to a single failure cause when possible.
- Do not bypass hooks (`--no-verify`) to force progress.
- If the failure is clearly unrelated to the PR and appears fixed on main, merge latest main instead of bloating the PR with unrelated fixes.
- If failures are flaky, retry once and report flake evidence.
- Re-run `gh pr checks --json name,bucket,state,workflow,link` after every push; the check set can change.

## Output

- Current CI status
- Failure summary and fixes applied
- PR URL once hosted checks are green, if a PR exists

Based on loop-on-ci by Cursor (MIT), adapted by Copybook.
