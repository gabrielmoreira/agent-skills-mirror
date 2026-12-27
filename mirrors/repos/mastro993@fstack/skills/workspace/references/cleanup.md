# Cleaning up worktrees

**Goal:** disk space freed, with no work lost. Remove nothing before the user's answer.

1. **Survey.** Run `git fetch --prune`, then `python3 <skill-dir>/scripts/worktrees.py list` (`--json` for a machine-readable copy). It gives free disk, then per worktree: size, last activity, merge state (`yes`, `squash`, `pr`, `no`), uncommitted changes, ignored files found only there, commits on no remote, pull request state when gh works, and its advice (`keep`, `ask`, `remove`, `prune`) with a reason. Mark rows **in use** when the harness shows a chat or thread using them. On a forge other than GitHub, look up each branch's pull request state with its own CLI.
2. **Decide.** Sort the rows into three groups:
   - **To remove**: the `remove` and `prune` rows.
   - **Waiting for you**: the `ask` rows, each with its reason.
   - **Kept**: the `keep` rows, each with its reason, plus, whatever the advice, rows in use and any the user names, pinned with `git worktree lock --reason "<why>"`.

   Show the groups and ask once, even when the user asked for the clean-up: confirm the to-remove group, and for each waiting row keep, lock, or remove (removing one with uncommitted changes discards them). With no one to answer, reply with the groups and remove nothing.
3. **Remove.** Run `python3 <skill-dir>/scripts/worktrees.py remove <each confirmed path>` from a worktree that stays. It keeps each branch and refuses the main, current, and locked worktrees, and without `--force` ones with uncommitted changes, ignored files found only there, or unmerged commits on no remote. Pass `--force` only with the paths the user chose to remove despite that. Delete a branch only when the user asked: `git branch -d <branch>`, or `git branch -D <branch>` for a squash-merged one they confirmed.

**Reply:** the space freed (or the free disk now), then each group:

**Freed 2.4 GB**: free disk went from 11.2 GB to 13.6 GB.

- **Removed**: `../shop.worktrees/fix-cart-rounding` (1.6 GB, merged as #212), `../shop.worktrees/spike-search` (0.8 GB, squash-merged); both branches kept.
- **Refused**: `../shop.worktrees/feat-coupons`, 3 commits on no remote.
- **Kept**: the main checkout; `../shop.worktrees/feat-invoices`, locked as "release branch".
- **Waiting for you**: `../shop.worktrees/try-orm`, 4 uncommitted changes.
