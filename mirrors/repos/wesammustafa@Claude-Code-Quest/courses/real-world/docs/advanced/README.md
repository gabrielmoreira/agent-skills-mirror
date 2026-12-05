# Advanced: an ordering system you can release

<sub>**Advanced** · about 3 hours 30 minutes · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

It's the bakery's busiest month: online ordering, with the website's order page, the back office and the kitchen list all on one `api/`, confirmation and prep jobs in `jobs/`, and CI. Christmas pre-orders open on Friday 4 December at 09:00, and no pickup slot may be overbooked, whether an order comes online or by phone. You choose how the work runs, set its bounds, judge what comes back, and decide what ships. Each lesson starts with the bakery's repository as the lessons before it leave it, on that lesson's day. You read test results, diff summaries and settings files; you don't write code.

## You're ready for this level if you can

- [ ] Check a claim against the line it came from.
- [ ] Say which source wins when two disagree.
- [ ] Read a short settings file and say what it allows.

## Lessons

1. [Choose how to split the work](01-split-the-work.md): five jobs before Friday, from a second oven's slots to gift boxes online. Choose one session, subagents, parallel readers, a saved workflow or a scheduled run for each, by need and cost.
2. [Reconcile conflicting findings](02-reconcile-findings.md): two reviews disagree about the 08:00 slot on Christmas Eve. Decide which is right, shown with a test that fails before the fix.
3. [Bound an unattended run](03-bound-an-unattended-run.md): an overnight `claude -p` run moves every menu record to all 14 allergens, within set bounds, and reports success. Read what it changed before you accept it.
4. [Recover from a partial failure](04-recover-from-a-partial-failure.md): the confirmations run says success, but 12 gift-box customers got no email. Find the cause in the run's own evidence and rerun only what failed.
5. [Share the workflow with its limits](05-share-the-workflow.md): Sam will run the release workflow tomorrow. Write `LIMITS.md`, share the runner's settings, and stop Sam's dry run at the first limit it crosses.

## Capstone

[Launch day for online ordering](capstone.md): a late allergen change, a run that says success, reviewers who disagree, and a go/no-go call with its evidence.

## Optional labs

[Parallel worktrees and real merges](lab-parallel-worktrees.md): the hands-on side of lesson 1, Choose how to split the work, on the bakery's repository. Build the kitchen list's print view and Sam's gift box endpoint at once, in two Claude Code sessions, each in its own Git worktree; review both changes before either commits, merge both into `main` and remove the worktrees. No core lesson or capstone depends on it.

[Goals and saved workflows](lab-goals-and-workflows.md): the engineering side of lessons 1 and 4, on the bakery's repository. Keep one session working until Sam's red API suite passes, and know what the goal's evaluator did and didn't verify; then save a workflow that has one agent look at each file, a second agent check each finding, and reports only what was confirmed. No core lesson or capstone depends on it.

[Script Claude Code with `claude -p`](lab-script-claude-code.md): the hands-on side of lesson 3, Bound an unattended run, on the same repository. Write a script that has Claude review each staged change with nobody at the keyboard, bound to reading, with its findings in a shape you define, and that fails loudly when the run does. Then check the review's findings before you act on them. No core lesson or capstone depends on it.

[Claude review on a pull request](lab-release-review.md): the engineering side of the Advanced capstone's go or no-go, on a new copy of the bakery's repository. Run Claude Code in GitHub Actions with every limit in the workflow file, read a failed run, give the review's job token only what it needs, and merge or hold on a green run of the exact commit it judged. No core lesson or capstone depends on it.
