---
name: workspace
description: Use when the user asks for a clean branch or worktree, when new work would touch a checkout that holds other work, or when cleaning up old worktrees.
compatibility: Needs git 2.36 or newer and python3. Uses gh for pull request state when it's installed.
---

# Workspace

**Goal:** a clean branch or worktree for the task, set up to run, with the project's checks recorded before any change. The user's checkout stays exactly as it was.

To list, prune, or remove worktrees, follow [references/cleanup.md](references/cleanup.md) instead.

`<start>` is `origin/<default>`, or the local tip of the base branch the caller names.

1. Run `git status -sb`, `git worktree list`, and `git fetch`, then pick:
   - **Reuse** the worktree the harness made for this task, when it is clean with nothing in `git log <start>..HEAD`: `git merge --ff-only <start>`.
   - **New worktree** when the checkout holds other work or several agents will work at once.
   - **New branch in place** when it is clean and on the default branch.
2. Create it, named the repo's way, with no upstream, and record the base SHA:
   - With a harness tool that moves the session into a worktree (such as `EnterWorktree`), use it. Add its folder to `.git/info/exclude` first when it isn't ignored. Inside, fix what differs: `git branch -m <branch>`, `git reset --hard <start>`, `git branch --unset-upstream`.
   - Otherwise `git worktree add --no-track -b <branch> <path> <start>`, where the repo keeps worktrees, else in a sibling folder outside it.
   - In place: `git switch --no-track -c <branch> <start>`.
3. Set it up the way the repo documents, installing in the lockfile's locked mode.
   - `python3 <skill-dir>/scripts/worktrees.py ignored --from <original checkout>` lists the ignored files missing here. Create them from their templates. Copy one that may hold secrets only when the user or the repo's docs say so.
   - Give the worktree its own ports, database, data folder, and container names, and name what can't be separated.
4. Run every check the project has, once, and record each result. Fix failures caused by setup. Report other failures without fixing them, and ask whether to go ahead; with no one there, go ahead. A check the project lacks is "not run"; don't install one.

## Parallel agents

Whoever starts them makes each agent its own worktree with steps 2 to 4 and `git worktree add`, and passes its absolute path.

Set work aside with a WIP commit on your own branch, never `git stash`.

**Reply:** the workspace, its branch and base SHA, the setup, the ignored files, the shared resources, the baseline, and what waits on the user.
