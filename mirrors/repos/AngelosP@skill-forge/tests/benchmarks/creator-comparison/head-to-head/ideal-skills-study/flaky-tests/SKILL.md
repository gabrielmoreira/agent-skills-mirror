---
name: flaky-tests
description: Finds flaky tests in CI run results (input.json with runs of {commit, test, outcome}) and writes flaky-tests.csv with each flaky test's number of flaky commits and failures. Use when asked which tests are flaky or intermittent in a CI pipeline's results.
---

# Flaky tests

Find the flaky tests in `input.json`. Write exactly one file beside it, `flaky-tests.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. A test is **flaky on a commit** when that same commit has at least one `pass` **and** at least one `fail` for it.
2. Only tests flaky on at least one commit are listed. A test that fails on one commit and passes on a different commit (but never both on the same commit) is **not** flaky. Tests that always pass or always fail are not listed.
3. `flaky_commits` = the number of commits on which the test is flaky.
4. `failures` = the number of failed runs of the test across **all** commits, flaky or not, counting every failed run (two failures on one commit count as 2).

## Output

`flaky-tests.csv`: header `test,flaky_commits,failures`. Rows by failures, **most first**; equal failures → test name in ascending ASCII order (not by flaky_commits, not by first appearance).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Build a small grid: for each test, for each commit, the number of passes and fails.
2. Mark commits that have both; drop tests with none marked.
3. Add up all fails per remaining test, then sort.
