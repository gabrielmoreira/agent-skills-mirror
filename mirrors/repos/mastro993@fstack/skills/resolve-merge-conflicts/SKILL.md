---
name: resolve-merge-conflicts
description: 'Resolve the conflicts from a merge, rebase, or cherry-pick so the result serves both sides'' intent.'
disable-model-invocation: true
compatibility: Needs git 2.45+ (for `git log --merge` during a rebase or cherry-pick). Works best with the gh CLI and the issue tracker's CLI or MCP, where the reasons behind each side live.
---

# Resolve merge conflicts

**Goal:** a result that serves what both sides meant, with nothing lost unseen.

Name the sides by what they are ("PR #42", "main"), never ours or theirs. The **landing side** is the change the user is trying to get in.

1. **Start.** Continue an operation `git status` shows. Otherwise `git fetch`, and use the operation the user named, else the repo's convention, else a merge when the branch is pushed. Record `git rev-parse HEAD`. Start with `git -c merge.conflictStyle=zdiff3 merge origin/main` (same for `rebase`); for one already stopped, `git checkout --conflict=zdiff3 -- <file>` on files not edited yet. When the checkout is busy, leave it alone and work in `git worktree add --detach ../<repo>-conflicts origin/<branch>`.
2. **List** the conflicts with `git diff --name-only --diff-filter=U`, and the files both sides changed since the merge base. For lockfiles, generated files, binaries, and deleted or renamed files, read [references/special-files.md](references/special-files.md).
3. **Recover intent.** For each hunk that doesn't explain itself, write down what each side meant and why, with its source: `git log --merge -p -- <file>` (`git show REBASE_HEAD` in a rebase), the commit's PR (`gh api repos/{owner}/{repo}/commits/<sha>/pulls`), its issues, and its tests. When it can't be recovered, note it and read the code narrowly.
4. **Resolve.** When both can hold, write code that does both, and keep both sides' tests. When they can't, take the landing side, change only the tests of what you dropped, and report the loss. Ask first when that would drop a security or data-loss fix. Add nothing that serves neither side. `git add` each file; `git diff --cached --check` finds leftover markers.
5. **Check.** Run everything CI runs. Fix what the resolution broke, and code that merged cleanly but breaks together. Report what also fails on the base. In a rebase, run the fast checks at each stop and everything at the end.
6. **Finish.** `git commit --no-edit`, with a body line per non-obvious hunk, or `GIT_EDITOR=true git rebase --continue` (`cherry-pick`, `revert` the same) until done, never `--skip`. Check that no commit was lost. For a PR, push (`--force-with-lease` after a rebase); leave a local merge local. Remove your worktree.

**Reply:** per conflict that wasn't mechanical, the file, each side's intent with its source, and the resolution with what was lost. Then the mechanical ones in one line, clean merges that broke together, the checks, what you couldn't recover, bugs noticed, and the starting SHA after a rebase.
