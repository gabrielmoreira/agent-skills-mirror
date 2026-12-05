---
name: workspace
description: Use when starting a code change that needs a clean branch or worktree off the default branch or another local branch with the checks run first, when giving each parallel agent its own worktree, or when cleaning up old worktrees or getting disk space back from them.
compatibility: Needs git 2.36 or newer and python3. Uses gh for pull request state when it's installed.
---

# Workspace

Give a task a **workspace**: a throwaway branch or git worktree off the up-to-date default branch or a branch the caller names, holding no unrelated work, set up to run, with a **baseline** of the project's checks recorded before any change. The user's own checkout stays exactly as it was: its branch, its uncommitted changes, its untracked files.

To list, prune, or clean up old worktrees, get disk space back from them, or remove a workspace after its merge, follow [references/cleanup.md](references/cleanup.md) instead of the steps below.

**Start point.** A new branch starts from `origin/<default>`, fetched in step 1. When the caller names a base branch, a local branch that may have no remote copy (an integration branch, say), it starts from that branch's local tip, used as it is. The steps write `<start>` for whichever applies.

## Steps

1. **Locate.** Run `git status -sb`, `git worktree list`, and `git fetch`, then pick one case:

   - **Reuse** the worktree you're in when the harness already made it for this task: `git rev-parse --git-dir` differs from `git rev-parse --git-common-dir`, the tree is clean, and `git log <start>..HEAD` is empty. Bring it up to date with `git merge --ff-only <start>`.
   - **New worktree** when the current checkout holds other work (uncommitted changes, or a branch with its own commits), or several agents will work at once.
   - **New branch in place** when the checkout is clean, on the default branch, and one agent works, unless the user or the repo prefers worktrees.

   Done when one case is chosen.

2. **Create.** When reusing, only record the base. Otherwise, name the branch as a calling skill names it, else the way the repo names its branches, and start it from `<start>` with `--no-track`, so a later push can't land on the branch it started from: `git worktree add --no-track -b <branch> <path> <start>`, or `git switch --no-track -c <branch> <start>` in place. Put a worktree in the folder the repo or harness already uses for worktrees (where `git worktree list` shows them, or what the repo's docs say), otherwise in a sibling folder outside the repository; a folder inside the repository only when it's ignored. Record the **base**: the SHA of `<start>` the branch starts from. Done when the branch exists, `git status` is clean, and `git log <start>..HEAD` is empty.

3. **Set up.** Follow the repo's own setup: its README, contributing guide, agent instructions file, task runner, devcontainer, and the setup steps in CI. Install dependencies with the tool the lockfile names, in its locked mode (`npm ci`, `uv sync --locked`, `cargo fetch --locked`).

   - **Ignored files.** A new worktree gets tracked files only. Run `python3 <skill-dir>/scripts/worktrees.py ignored --from <the checkout the repo was used from>` inside the new worktree: it lists ignored files that are missing here (`.env`, `*.local` config, keys) and ignored folders (dependencies, build output, which setup usually rebuilds). For each file the project needs, create it from its committed template when the docs say so. Name each file that may hold secrets or personal settings to the user, and copy it only on their say-so or the repo's documented step.
   - **Shared resources.** When the project runs a server, database, queue, or containers, find what two worktrees would fight over: fixed ports, a database name or data folder outside the tree, container or volume names that are fixed or derived from the folder name, fixed temp paths, caches keyed by path. Give this worktree its own through the project's settings (a port in an env var, a separate database name), and name what can't be separated.

   Done when setup ran without errors, each missing ignored file is created, waiting on the user, or judged unneeded, and each shared resource is listed with how it's separated.

4. **Baseline.** Before any change, run the project's checks once in this workspace: its test suite, plus its typecheck, lint, format, and build checks when it has them (the CI config shows which). Work with the checks the project has: report a kind it lacks as not run, and never install or borrow one from outside the project for the occasion. Record each check's result, naming what fails. A failure caused by setup (a missing env file, a port already taken) is a setup problem: fix the setup and run again. Report a red baseline as found, with the failing checks and the lines that show them, leave it unfixed, and ask whether to go ahead; with no one to answer, go ahead and carry the red baseline into the report. Done when each check the project has has a result recorded from this workspace, and each kind it lacks is recorded as not run.

## Parallel agents

Whoever starts parallel agents gives each one its own worktree through steps 2–4 (its own branch, ports, and data), and passes each agent the absolute path of its worktree. When the agents build on work not yet on the default branch, such as an integration branch, the caller names that branch as the base, and each worktree starts from its local tip in place of `origin/<default>`. Each agent works only inside its own path, one agent per worktree.

## Setting work aside

Set work aside with a WIP commit on your own branch, amended or reset later, or in a separate worktree. The stash is one stack shared by every worktree of the repository, so another session can pop an entry you pushed with `git stash`.

## Reply

When another skill called this one, hand the workspace, base, setup notes, and baseline back to that skill, whose rules win for the reply. Otherwise lead with the workspace and its base, the SHA with where it came from (`origin/<default>`, or the branch the caller named), then each part of its setup. For example:

**Workspace** `/home/dev/src/shop.worktrees/fix-search-ranking` on `fix/search-ranking`, base `3f9c2a1` (`origin/main`).

- **Setup**: `pnpm install --frozen-lockfile`, then `pnpm db:migrate`.
- **Ignored files**: `.env.test` created from `.env.test.example`, as the README says; `.env` copied from the main checkout at your say-so; `certs/dev.key` waiting for you.
- **Shared resources**: the dev server on port 3101 through `PORT`; database `shop_fix_search_ranking` through `DATABASE_URL`; the cache container on port 6379 is shared and can't be separated.
- **Baseline**: tests fail (`search.test.ts › ranks exact matches first`: expected `["tent", "tents"]`, got `["tents", "tent"]`), typecheck passes, lint passes, build passes.
- **Waiting on you**: `certs/dev.key`, and whether to go ahead on the red baseline.
