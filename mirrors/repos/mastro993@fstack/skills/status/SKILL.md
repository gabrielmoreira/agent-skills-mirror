---
name: status
description: 'Catch up on work in two minutes: what waits on you, what changed, and what is blocked, with links to the evidence.'
disable-model-invocation: true
compatibility: Needs git, python3, and gh or the project's tracker CLI. Reads the logbook, handoff, pr-babysit, workspace, and writing skills from the same plugin, and offers the verify skill for claims nobody checked.
---

# Status

Turn the **trail** of some work (its commits, its `wip:` resume note, its logbook, its pull request, its issues) into a **status report** a person reads in two minutes: what waits on them, what changed, what is blocked, and what nobody checked, with a link to checkable evidence for every claim. When another skill calls this one, its rules win for scope and the reply.

Other fstack skills this one names live at `../<name>/SKILL.md` from this file; load them from there.

Resolve the `prose` role as [roles.md](../chef/roles.md) says, stepped up for a long report (a parent issue, many branches, everything open): the work is reading and sorting, with no code to judge. When it resolves to a model other than yours or an effort above yours, hand this skill to a subagent on that model; otherwise run it in this session.

## Read-only

Record `git status` before the first read; the tree ends the same. It reads the trail as it is, with these commands (script paths relative to this file):

- `git log`, `git show`, `git diff`, `git status`, and `git fetch`, which moves only remote-tracking refs.
- `python3 ../logbook/scripts/logbook.py` with `list`, `show`, and `check`.
- `python3 ../pr-babysit/scripts/pr_watch.py peek <PR>`, since `snapshot` and `wait` mark events seen and would hide them from a pr-babysit watch.
- The Read, Blocked by, Parent or children, and Existing PR commands for the project's tracker in `references/trackers.md`.
- `python3 ../workspace/scripts/worktrees.py list`.

A `wip:` note is read at the branch tip and left in place; unpacking it is the Resume of `../handoff/SKILL.md`. Screenshots come from the trail, since taking one means launching the app. Code, commits, branches, pull requests, comments, CI runs, jobs, and servers stay as the report found them.

## Units

A **unit** is one branch of work with what hangs off it: its pull request, its logbook (`refs/logbook/<branch>`), its `wip:` note, and the issue it references. An issue with no branch or pull request yet is a unit too, in state "to do". Every scope expands to a list of units, one per branch however many sources name it, and every unit is read the same way.

- **Default**: the current branch. On the default branch with no scope named, the scope is everything open.
- **A parent issue**: its sub-issues, recursively, from trackers.md's Parent or children row, each with its branch or pull request from the Existing PR row.
- **A set of pull requests or branches**: one unit each.
- **A logbook**: the branches its entries carry.
- **Everything open**: the open pull requests, the `worktrees.py list` rows with unmerged or uncommitted work, and the logbooks from `logbook.py list`.

## Steps

1. **Scope.** Run `git fetch`, then expand the scope the user named, or the default, into units. Done when every unit is listed with its branch, pull request, logbook, `wip:` note, and issue, each one found or marked "none".

2. **Read** each unit's trail:
   - The issue's State and Blockers, recorded as the Record an issue section of `references/trackers.md` defines them.
   - `git log <default>..<branch>` with the commit bodies, and the tip `wip:` note's sections, laid out under Resume note in `../handoff/SKILL.md`.
   - The pull request's `peek`: its state, review, whether it can merge, failing checks with their run links, and threads awaiting reply.
   - The logbook's `show` (entries, verdicts, and "not run" labels) and `check` (rewritten history, evidence that moved).

   With no logbook and no note, the commits, pull request, and issues are the trail. Done when every unit has a state and every source it has was read, or is named with its read error.

3. **Sort** every finding into one bucket:
   - **Waiting on the person**: a call only they can make. An open question in the trail, an assumption logged in place of their answer, a merge or approval, a product call, a contradicted claim, a runner's `NEEDS_CONTEXT`.
   - **Blocked**: a failing check, a conflict, a blocker issue whose work is unmerged.
   - **Changed**: what is different for a person using the product.
   - **Unchecked**: anything the trail claims that nobody checked. A logbook claim labeled "not run" or an entry with no verifier verdict, a line under handoff's "Unverified or claimed", a "Verified" line that ran on an older commit than the tip, a pull request checklist tick with no test or check run behind it, anything about the running app.

   Work that changed nothing for the person (refactors, renames, reruns, housekeeping) drops out unless it blocks. Done when every finding sits in one bucket or dropped out for that reason.

4. **Write** the report in the shape below, following `../writing/SKILL.md` through its checks. Done when the report keeps every limit and rule under Report and `git status` matches the one recorded at the start.

## Report

Sections in this order, each left out when its bucket is empty:

- **First sentence**: what waits on the person, or that nothing does and who or what the work waits on instead.
- **What happened**, from the Changed bucket, under 100 words, pictures first. Screenshots first: attached to the pull request, in a verify evidence folder, or at an artifact path the trail names. Then a small diagram of at most six boxes with at most eight words each, only when the change's flow reads clearer as boxes. Then the words.
- **Decisions**, about 30 words each: the call, the pick, what it changes for users, the evidence, and the risk. For a choice between options, each option with its gain and its cost. Only decisions that change something for users or wait on the person.
- **Blocked**: each blocker with its link: the CI run, the conflicting pull request, the blocking issue.
- **Unchecked**: each claim labeled unchecked, with where it came from. A claim about the running app comes with an offer to run the verify skill (`../verify/SKILL.md`), started when the user says go; the report runs no checks of its own.
- **Units**, for a wide scope: one line per unit with its state and link.

Every claim links to something checkable: a pull request, a commit, a `file:line`, a logbook entry ID, a CI run. The logbook's digest stays in the logbook: cite entry IDs and give the `show` command with the script's real path, since the logbook skill's Present step prints it. Write what a person sees: "the tests fail on `cart.test.ts`", not "CI is red"; "ready to merge", not "mergeStateStatus CLEAN".

## Inside another workflow

Called by another skill, such as an unattended run at its end, take the scope it gives as the whole scope: step 1 expands it into units and adds none beyond it. The report is that run's end report.

## Reply

The reply is the report. It ends offering the next step the report implies, such as the verify skill on an unchecked claim about the app, or the decision the person owes, and starts it only when the user says go. For example:

One call waits on you: whether reminder emails go out on weekends. PR #84 stays blocked until the test below passes.

**What happened**

![Reminder email preview](https://assets.example/pr-84-reminder.png)

Customers with an unpaid invoice now get a reminder email 3 days before it is due (`src/reminders/schedule.ts:14`, `4e1a9c2`). The email links straight to the payment page (`src/reminders/email.ts:31`, `a81f0d3`). Work paused at `wip:` commit `b7d03f1`, not pushed; its next step is the failing date test.

**Decisions**

- **Weekend reminders (your call).** Sending exactly 3 days ahead keeps the timing but lands some emails on a Sunday. Moving those to Friday reaches people at work but arrives up to 5 days early. The run assumed exact timing (logbook entry `3f9a0c12`).
- **One reminder per invoice** (`src/reminders/schedule.ts:9`, entry `8b21e4d7`). A customer who ignores it gets no second email, so some invoices may be paid later.

**Blocked**

- The tests fail on `schedule.test.ts:48`: an invoice due on 1 March gets its reminder on 27 February where the test expects 26 February ([run 9182](https://ci.example/runs/9182)).

**Unchecked**

- The email shows the right amount in a real inbox, from the `wip:` note's "Unverified or claimed". The verify skill can check it.
- "Unit tests pass", logbook entry `c4d5e6f7`, ran on `9e2b111`, two commits before the tip.

Full logbook: `python3 <logbook-dir>/scripts/logbook.py show --logbook feat/invoice-reminders`.

**Next:** tell me whether reminders should skip weekends. Once the test passes, want me to check the email on the real app with the verify skill?
