# Cleaning up worktrees

Old worktrees hold disk space and sometimes the only copy of someone's work. The script reports what removing each one would cost and removes only the ones that are safe; the user decides what goes. Its advice is advice, never permission: nothing is removed before the user's answer.

## Steps

1. **Survey.** Run `git fetch --prune`, then `python3 <skill-dir>/scripts/worktrees.py list` (`--json` for a machine-readable copy). It takes the worktrees from git itself and gives free disk, then one row per worktree: size, last activity, merge state (`yes`, `squash`, `pr`, `no`), uncommitted changes, ignored files found only there (git deletes them with the folder; rebuildable ignored folders don't count), commits on no remote, pull request state when gh works, and its advice (`keep`, `ask`, `remove`, `prune`) with a reason. When the harness can tell which chats or threads use which worktree, mark those rows **in use**: the script can't see that and goes by the last HEAD move instead. When the repository lives on a forge with its own CLI, look up each branch's pull request state with that CLI. Done when every worktree has a row and the free disk is recorded.

2. **Decide.** Sort the rows into three groups:

   - **To remove**: the `remove` and `prune` rows.
   - **Waiting for you**: the `ask` rows, each with its reason.
   - **Kept**: the `keep` rows, each with its reason.

   The user's pinned and active work wins over the advice: a row marked in use, and any worktree the user names, moves to kept, and `git worktree lock --reason "<why>"` pins it so later surveys keep it too. Show the three groups and ask once; the request to clean up came before the user saw them, so it doesn't count as this answer. Ask them to confirm the to-remove group, and say for each waiting row whether to keep, lock, or remove it (removing one with uncommitted changes discards them). With no one to answer, end with the three groups as the reply and leave every worktree in place. Done when the user's answer covers every row, or the groups are the reply.

3. **Remove.** Run `python3 <skill-dir>/scripts/worktrees.py remove <each confirmed path>` from a worktree that stays, such as the main checkout. It checks each path against git's list again, keeps each branch, prints free disk before and after, and refuses the main and current worktrees, locked ones, and paths git doesn't list, plus, without `--force`, ones with uncommitted changes, ignored files found only there, or commits that are on no remote and not merged (a squash-merged one needs no `--force`). Pass `--force` only with the paths the user chose to remove despite that. Delete a branch only when the user asked for it: `git branch -d <branch>`, or `git branch -D <branch>` for a squash-merged one they confirmed. Done when every confirmed path is removed or refused with its reason.

## Reply

Lead with the space freed (or, before removing anything, the free disk now), then each group. For example:

**Freed 2.4 GB**: free disk went from 11.2 GB to 13.6 GB.

- **Removed**: `../shop.worktrees/fix-cart-rounding` (1.6 GB, merged as #212), `../shop.worktrees/spike-search` (0.8 GB, squash-merged); both branches kept.
- **Refused**: `../shop.worktrees/feat-coupons`, 3 commits on no remote.
- **Kept**: the main checkout; `../shop.worktrees/feat-invoices`, locked as "release branch".
- **Waiting for you**: `../shop.worktrees/try-orm`, 4 uncommitted changes.
