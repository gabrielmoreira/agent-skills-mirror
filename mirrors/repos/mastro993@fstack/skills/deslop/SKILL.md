---
name: deslop
description: Clean up the code and comments an agent wrote on your branch so they match the rest of the codebase before review.
disable-model-invocation: true
compatibility: Needs git, and the project's own checks.
---

# Deslop

**Slop** is code or commentary that goes against the **grain** of its codebase: a helper the repo already has, a guard for a state the types rule out, a wrapper with one caller, a comment that restates its line. The grain is the yardstick, not a rulebook: a try/catch is slop in a repo that lets errors propagate, and house style in one that wraps every handler.

Remove what the branch added and the codebase wouldn't have. Behavior stays the same, the diff ends no larger than it was, and changing nothing is a valid result.

## Scope

The lines the branch adds or changes since its merge-base with the default branch, or with the base the user names, uncommitted and untracked work included. Paths the user names narrow it; the whole repo is in scope only when the user asks. Everything else stays byte-identical, even in files the branch touched, and so do generated, vendored, minified, lock, and migration files.

## What goes

Remove a thing only when you can say what it costs, and look for its users first (code, tests, docs, configs, strings). When you can't tell what it is for, leave it and report it.

- **Code**: reinvented helpers and near-copies; wrappers, options, and interfaces with one use; shims for APIs this branch introduced; guards for impossible states; casts and suppressions added to quiet a tool; debug output, dead code, and scratch files; reformatting and refactors the task didn't need.
- **Comments**: ones that restate the code, narrate the edit, or talk to the reviewer; commented-out code; TODOs already done; notes the code or history shows are obsolete. Where a rename says it better, rename and drop the comment.

## What stays

- **Guards where outside input enters** (users, network, files, stored data, other processes), and authorization, transactions, idempotency, retries, timeouts, and concurrency control wherever they sit.
- **Comments a tool reads**: licences, pragmas, suppressions the code still needs, generated markers, doctests, docstrings shown at runtime, and docs a repo rule requires.
- **Comments that say what the code can't**: a reason, a constraint, an ordering or keep-in-sync rule, a vendor quirk, a tracked TODO. Check one against the code and history before you doubt it. If you still can't tell whether it is true, keep it and report it, since a deleted warning costs more than a stale one.

## Report, don't fix

Anything that changes what a caller, user, or operator sees goes in the reply with its proposed fix: a swallowed error, a missing boundary check, a bug, a weakened or deleted test, an API that doesn't exist, a comment that contradicts the code where the code may be the wrong one. Untracked TODOs that are still open are listed there too.

Finish with the project's checks no worse than before, using only what the project has set up. Leave the edits uncommitted unless a caller says otherwise.

## Reply

What the pass removed, grouped in plain words with the cost of each; what it left for the user and why; and the checks run.
