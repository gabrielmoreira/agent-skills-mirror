---
name: deslop
description: Use when the user wants the code an agent wrote on their branch cleaned up to match the rest of the codebase before review, such as "deslop", "remove the AI slop from my branch", "clean up what the agent wrote before review", or "make this diff look like we wrote it". Not for a pass over comments alone.
compatibility: Needs git, and the project's own test, typecheck, lint, and build tooling.
---

# Deslop

**Slop** is code that goes against the **grain** of its codebase: a helper the repo already has, a guard for a state the types rule out, a cast that silences the compiler, a wrapper with one caller, a comment that restates its line. The grain is the yardstick, not a rulebook: a try/catch is slop in a repo that lets errors propagate, and house style in one that wraps every handler. The pass keeps behavior unchanged, edits only what the branch wrote, and leaves the diff no larger than it found it. Every edit removes a named cost; changing nothing is a valid result.

## Steps

1. **Scope.** The default is the lines the branch adds or changes since its merge-base with the default branch, or with the base the user names, counting staged, unstaged, and untracked work. Read the default branch's name from the remote; when that command fails, take the local `main` or `master`.

   ```sh
   git symbolic-ref --short refs/remotes/origin/HEAD   # the default branch
   git diff "$(git merge-base HEAD <base>)"            # committed, staged, and unstaged changes
   git ls-files --others --exclude-standard            # untracked files
   ```

   Paths the user names narrow the scope. Generated, vendored, minified, and lock files are **skipped**: list them and leave them byte-identical. Learn the task the branch serves from its commits, branch name, and linked issue or pull request. Done when you hold every in-scope hunk, the skipped files, and the task in a sentence, or a note that it is unknown.

2. **Grain.** Read the unchanged code around each hunk, its callers and callees, and the repo's written rules: AGENTS.md, CLAUDE.md, CONTRIBUTING, lint and formatter configs. Then run the repo's checks once (tests, typecheck, lint, build: whatever it already has set up) to record the **baseline**. Done when you can state, for each hunk, how the codebase handles what it does (errors, validation, naming, control flow, tests, existing helpers), and the baseline result of each check.

3. **Judge** each hunk against the patterns below. A finding names its **cost**: a rule written twice that will drift, a failure hidden from the code that owns it, a layer every reader must trace. A finding with no cost is a nitpick and is dropped; layers alone are no cost. Before removing anything, state what it is for, reading its callers and history (`git log -S`, `git blame`) when the code doesn't say; when you still can't, leave it and report it. Done when every in-scope hunk is judged clean or carries findings, each with its pattern, its cost, and its kind: **neutral** (apply) or **behavior change** (report).

4. **Edit** the neutral findings one pattern at a time. Every edit lands on lines the branch added or changed; untouched code stays byte-identical, even in touched files. Before deleting a symbol, search every consumer for it (code, tests, docs, configs, env files, error and log strings), and search again afterwards for leftovers. After each pattern's group, run the narrowest check that covers it; a group that turns a check **red** is reverted whole and reported. A comment on code you delete goes with it. Done when every neutral finding is applied or reverted with its reason.

5. **Verify.** Rerun the checks on the final tree. A kind the repo lacks is reported as not run, never installed or borrowed. A failure on lines the pass didn't touch predates it: name it and move on. Read the full diff once. Done when the checks match or beat the baseline, every changed line is a finding the report names, untouched lines and skipped files are byte-identical, and the branch's diff against its base is no larger than before.

6. **Report** what the list at the end names. Leave every change uncommitted for the user.

## Behavior stays

Apply what leaves every observable result alone. Report, with the proposed fix, anything that changes what a caller, user, or operator sees: a catch whose try body can throw (dropping `catch { return {} }` around a config load turns a missing file into an error), a missing boundary check, and every bug you find. The user asked for cleanup, so a bug is reported, not fixed. A test that asserts behavior only ever gets stronger in this pass.

**Trust boundaries** keep their guards. A boundary is where outside input enters: user input, the network, another process, an external API, FFI, files, stored or published data. Code within one module sits inside it. Some guards stay wherever they sit: authorization, transactions, idempotency, retries and timeouts, concurrency control, compatibility for a current caller, and logging operations relies on. Agent code is under-guarded as often as over-guarded, so report each boundary missing its check alongside the inner checks you remove.

## Patterns

Each pattern gives its tells, then the fix in the local idiom.

- **Reinvention**: a new function doing what an existing helper, the standard library, or an installed dependency already does; near-copies across files; the same validation in the parser and its consumer; the same read or fetch repeated or run in a loop. Call the existing one and delete the copy; validate once, at the boundary; hoist or reuse the read.
- **Ceremony**: a function that only renames or forwards; a factory, interface, or registry with one implementation; options, flags, or parameters nobody passes; aliases, adapters, or deprecated names for APIs this branch introduced; a result envelope (`{success, error, data}`) unlike the local error style; arrow-shaped if/else. Inline and delete; use the local error convention; flatten with early returns or the file's usual idiom. A shim stays when a current caller, a stored value, or a published contract needs it.
- **Paranoia**: null and type guards for states the types or callers already rule out; try/catch around code that cannot throw. Delete, keeping every guard at a trust boundary.
- **Swallowed failure**: a catch that only logs and continues, returns a default, or rethrows something generic; a fallback that hides a failure; one failure logged at several layers; logs repeating what is already returned or thrown. Let the error reach the code that owns it, catching only to recover, translate, or clean up, and log once, where the failure is owned.
- **Escape hatch**: a cast to a catch-all type (`any`, `Object`, `interface{}`) or a generic map, a non-null assertion, a new lint or type suppression, each added to quiet an error. Narrow the type or fix the cause; when the cause sits outside the branch's lines, report it.
- **Narration**: a comment that restates the line below it, narrates the edit ("now we…", "updated as requested"), or talks to the reviewer; a doc comment unlike the file's own, such as a full parameter block in a file that documents nothing. Delete it, or trim the doc comment to the file's habit. A comment stays when a tool reads it (licence, pragma, suppression, generated marker), a repo rule requires it, or it gives a reason, constraint, or invariant the code can't show.
- **Leftovers**: unused imports, parameters, variables, and exports; commented-out code; print and console calls and tracing toggles, unless output is the product; stub returns. Delete; report a stub on a live API instead.
- **Gamed tests**: mocks of internal collaborators, assertions that a mock was called, expected values copied from current output, tests hard-coded to pass. Test through real code, mocking only at process and network seams, and assert the value the requirement implies. A test the branch deleted or weakened is reported with its restore, since the task may have meant the change.
- **Drift**: reformatting, renames, and refactors the task didn't need; names a sentence long or in a style unlike the file; marketing words ("robust", "production-ready") and emoji in logs and docs; files nobody asked for, such as summary notes and scratch scripts. Revert the drive-by change, or report it when the task is unknown; match the local names, following every caller; use plain words; delete a file that is clearly scratch and that nothing references, and report the rest.
- **Hallucination**: an import, package, or method absent from the lockfile or the library's API. Report it with what you checked; picking a replacement changes behavior.

## Report

Lead with one to three sentences: what the pass changed and what it leaves for the user. Then one line per item, naming its location, and drop empty groups:

- Removed, grouped by what it was in plain words ("a copy of an existing helper", "checks that can never fail"), each with its cost.
- Reported with its proposed fix: behavior changes, bugs, missing boundary checks, unclear purposes, hallucinated APIs, weakened tests, drive-by changes when the task is unknown, unrequested files kept.
- Groups reverted after a check went red, and skipped files.
- Each check run and its result against the baseline, and the command for each check not run.
