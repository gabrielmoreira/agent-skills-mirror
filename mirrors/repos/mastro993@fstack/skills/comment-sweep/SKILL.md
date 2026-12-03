---
name: comment-sweep
description: Use when the user wants the comments in their branch, diff, or whole repository cleaned up or audited, such as "clean up the comments I added before review", "strip the AI-written comments", "remove the commented-out code", "sweep every comment in the repo", or "do these comments earn their place?".
compatibility: Needs git.
---

# Comment sweep

Comments rot: no compiler checks them, and generated code adds them by the dozen. The default verdict is **delete**, and the keep list is a short leash: a comment survives only as a directive, a contract, a foreign why, or a tracked TODO. Doubt after investigating means delete. Code that leans on a comment to make sense is the real problem, and its fix is code.

## Steps

1. **Scope.** The default is **branch scope**: comments on lines the branch adds or changes since its merge-base with the default branch, or with the base the user names, counting staged, unstaged, and untracked work.

   ```sh
   git diff "$(git merge-base HEAD <base>)"   # committed, staged, and unstaged changes
   git ls-files --others --exclude-standard   # untracked files
   ```

   **Full scope**, every comment in the repo, is for when the user asks for it. Paths the user names narrow either scope. Generated, vendored, minified, lock, and migration files are **skipped**: list them and leave them byte-identical. Find every comment syntax each file holds (HTML, template, MDX, notebook code cells, shell, Docker, Terraform, TOML): a Python docstring is a comment; text inside a string, template literal, or regex is code. Then read the repo's rules on comments: AGENTS.md, CLAUDE.md, CONTRIBUTING.md, and lint rules that require docs (eslint jsdoc/require-jsdoc, Rust missing_docs, revive exported, ruff or pydocstyle D rules, detekt UndocumentedPublic\*). Done when you hold every in-scope comment and the repo's doc rules.

2. **Judge** each comment against the verdicts below. Investigate every comment that claims **weight** before judging it: IMPORTANT, do not remove, order matters, keep in sync, too risky, fine for now, workarounds, long justifications, and every lint or type suppression. Read the nearby code, trace the symbol it names and its callers, read its history (`git log -L`), and look up the suppressed rule. Done when every in-scope comment has a verdict and a reason, and every weighty verdict names its evidence (a caller, a commit, a version, the rule's docs).

3. **Edit** comments. Delete a comment whole: its markers, its line when nothing else is on it, and the blank line its removal doubles. Trim a kept comment by cutting, keeping the original words. Fix spacing by hand, on touched lines only. In branch scope, comments the branch didn't touch stay byte-identical, even in files it touched. Done when every verdict is applied.

4. **Fix** the trivial reshape targets and approved encodings in scope: a rename (follow every caller, tests included), a dead path or parameter dropped, the real API used, a workaround removed when the pinned version already fixes its upstream bug. Keep behavior unchanged, and fix the cause; a guard against the symptom is never the fix. A suppression goes only when the code becomes correct; loosening a type or check to quiet the tool is no fix, so the suppression stays and is reported. A fix that needs a design, or changes a public name or signature that code outside the repo may use, stops at a sketch in the report. When the root cause is out of scope, make the smallest in-scope fix and report the rest as open. Done when each reshape target is fixed or has its sketch.

5. **Verify.** Read the full diff. Then run once, only what the repo already has set up: its tests when code or a docstring with examples changed, the doc-requiring linter when you deleted or trimmed docs, and the tool that reads a suppression you removed. A tool that needs installing first is reported as not run, with its command. A failure on lines the sweep didn't touch predates it: name it and move on. Done when every changed line is a judged comment edit or a reshape fix the report names, behavior is unchanged, out-of-scope comments and skipped files are byte-identical, and the repo's checks pass or are reported as not run.

6. **Report** what the list below names, then offer the encodings for unenforced constraints and the sketches for open reshape targets. Leave every change uncommitted for the user to review.

## Keep

- **Directive**: a comment a tool reads. Licence, copyright, SPDX, and attribution for copied code; @generated; build tags and pragmas; `SAFETY:`; Deprecated:; doctests and doc examples; docstrings read at runtime (CLI help, OpenAPI); formatter switches (prettier-ignore, fmt: off/on); and suppressions (eslint-disable, @ts-expect-error, noqa, type: ignore, swiftlint:, ktlint-disable) of a rule that is style-only, pedantic, or wrong for this line.
- **Contract**: a doc comment a repo rule requires, or a public API's contract (inputs, errors, units, invariants, thread-safety). Trim it to the contract.
- **Foreign why**: non-obvious behavior forced by something this code cannot change (an external dependency, platform, vendor, or protocol), proven true today on a live path; or an issue, RFC, or spec link that explains a constraint the code can't express.
- **Tracked TODO**: a TODO that links an open issue. One linked to a closed issue is deleted, or relinked to its follow-up issue.

## Delete

Everything else goes, whole: a long justification with no keep verdict is deleted entirely, never trimmed into a shorter one. These verdicts also carry follow-up work:

- **Reshape target**: a surprise in our own code. Delete the comment, and flag the exact symbol with the code change that makes the behavior obvious without prose: a rename, extraction, type, assertion, or restructure (`timeout // ms` → `timeoutMs`; "must be called on the main thread" → a main-thread annotation). A suppression of a rule that catches real bugs (correctness, safety, types) makes the guilty code a reshape target; the suppression stays until the fix, and goes with it.
- **Constraint**: a rule about our own code that must keep holding (ordering, keep-in-sync, thread or actor, an invariant), or a decision that spans several modules or records rejected options. Propose the cheapest encoding: a test, assertion, type, annotation, or lint rule; for a decision, a decision record (ADR) in the repo's decision log with a one-line pointer at the code site. Encode it only with the user's approval, which an unattended run needs already in its request. Approved: encode it, then delete the comment. Otherwise delete the comment and report the constraint as **unenforced**, with its encoding.
- **Debt**: TODO, FIXME, HACK, XXX, "temporary", "workaround until…". Done in the code: delete. Tracked: keep. Untracked and still open: paying it changes behavior, so delete the comment and report it as **open debt** to file, with what it said.
- **Mismatch**: a false or stale comment. Delete it or cut its false part, and report it: the code may be the bug.

## Report

Name each item's location, and take every count from the final diff.

- The scope, and how many comments were deleted and kept.
- Deleted per verdict, with the evidence for each investigated comment; kept per verdict.
- Reshapes fixed: the symbol and the change.
- Reshape targets left open, with the sketch.
- Unenforced constraints, with the proposed encoding.
- Mismatches.
- Open debt to file, with what each comment said.
- Skipped files.
- Each check run and its result, and the command for each check not run.
