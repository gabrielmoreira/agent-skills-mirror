---
name: simplify
description: Review current git changes across reuse, simplification, efficiency, and abstraction clarity, then apply safe cleanups directly.
disable-model-invocation: true
---

# Simplify Changed Code

Review the code changed on the current branch or working tree for **reuse, simplification, efficiency, and abstraction clarity**, then apply valid cleanups directly.

Scope boundary: you are improving code quality on changed code, **not** hunting for correctness bugs or redesigning unrelated modules. Do not change intended behavior.

## Step 1: Gather the Diff
- If the user passed a file, directory, or commit range, scope to that target.
- Otherwise, inspect the working tree (`git diff` and `git diff --cached`). If the working tree is clean, diff the current branch against the default branch (`git diff main...HEAD` or `master...HEAD`).
- Read the surrounding context of each changed file so you understand existing helpers, conventions, and types in the codebase.

## Step 2: Review Across 4 Angles
If subagents are available in your session, run these 4 review passes in parallel on the diff (otherwise run them sequentially as distinct passes). Each finding must cite `file:line`, a one-line summary, and the concrete cost (what is duplicated, wasted, or harder to maintain).

### 1. Reuse
- New helper functions or logic that duplicate an existing utility in the repo.
- Copy-pasted blocks across changed files that belong in one small shared helper.
- Hand-rolled logic where a standard library or already-installed dependency handles it cleanly.

### 2. Simplification
- Unnecessary nesting, redundant boolean checks, dead branches, or leftover debug code.
- Over-engineered indirection (single-use wrappers, premature abstractions, pass-through classes) introduced in the diff.
- Verbose conditionals or loops that read much more clearly with early returns or idiomatic expressions.

### 3. Efficiency
- Redundant I/O, repeated queries/loops over the same collection, or avoidable O(n^2) work introduced in the diff.
- Unnecessary allocations, re-renders, or work performed inside hot loops that can be hoisted.
- Missing early exits or unbounded work on large inputs.

### 4. Abstraction Clarity (Altitude)
- Functions mixing high-level orchestration with low-level parsing/formatting details.
- Misleading names, unclear parameter ordering, or comments that restate what the code already says instead of explaining *why*.

## Step 3: Apply Safe Cleanups
- Deduplicate findings that point to the same code.
- Apply each valid fix directly.
- **Skip** any finding that would:
  - Alter externally observable behavior or public API contracts.
  - Require sweeping edits outside the reviewed diff.
  - Trade readability for cleverness or micro-optimization.
- If the repo has a fast test/typecheck/lint command for the touched files, run it to confirm the cleanup broke nothing.

## Step 4: Report
Finish with a brief summary:
- **Applied:** bullet list of cleanups made (`file:line` — what changed and why).
- **Skipped:** any notable findings intentionally skipped and why (or confirm the diff was already clean).
- **Checks:** result of any test/lint/typecheck run.
