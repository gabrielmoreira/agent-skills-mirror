# Implement issues

Issues in, checked branches out. The issue is the **contract**: its acceptance criteria say what gets built, and you decide only how. Anything it doesn't ask for (a refactor you'd like, a bug you spot, the next issue's work) goes in the reply's Follow-ups, never into the diff: whoever reviews the branch checks it against the issue, and every unrequested line is one they must work out the intent of.

**One issue** follows [One issue](#one-issue). **Several issues, or a parent** (an epic, a tracking issue, or a whole plan file, whose work lives in its sub-issues), named in the task or found while reading the issue, follow [Several issues](#several-issues): its plan lists each issue with its state, runs each one through One issue, and checks the parent's own criteria at the end.

The **tracker** holds the issue (GitHub, GitLab, Jira, Linear, Azure Boards, …, or a plan file in the repository); the **code host** holds the repository. Often one service is both; with Jira or Linear they differ. The status skill's [trackers.md](../../status/references/trackers.md) has each one's commands and pitfalls: read the parts for yours before the first call. Find the tracker from the reference, the project's docs (README, CONTRIBUTING, AGENTS.md or CLAUDE.md), and the git remote, as trackers.md's first table shows, and reach it with the first tool that works: an authenticated CLI, its MCP server, or the API. A plan file the user points at, or one of its task IDs, is the tracker, through trackers.md's Plan file section.

Whatever you tell the user about what the code does cites its evidence: a file:line, or a command you ran and its output. A suspicion you haven't checked is either checked first or labelled as one; a confident wrong claim costs the reader more than silence.

Every issue's run ends with exactly one status, as its reply's last line: `STATUS: <status>, <short reason>`.

| Status | When |
| --- | --- |
| `DONE` | Every automated checklist item has its passing test committed on the branch, and full verification matches or beats the baseline. Concerns and manual checks are listed in the reply. |
| `NEEDS_CONTEXT` | A person must answer or decide: missing criteria, open questions, the issue and the code disagree, a breaking or out-of-scope change. |
| `BLOCKED` | Something outside the conversation must change first: an unmerged dependency, the same failure after two attempts, tooling you can't run. |

## One issue

One issue in, one local branch of commits out.

**You own the contract and the hand-back. [implement](../../implement/SKILL.md) builds the code, [handoff](../../handoff/SKILL.md) resumes a paused branch, and [logbook](../../logbook/SKILL.md) keeps the decisions.**

The run ends at the **hand-back**: the branch, committed and checked out, and the reply. Merging it and the next issue are the user's calls, made after the run.

The **base** is the up-to-date default branch, unless the caller names a base branch ([Several issues](#several-issues) names its integration branch). The issue's branch starts from the base, a blocker counts as merged when its work is in the base, and every diff runs from the base. Never build on another issue's unmerged branch.

### Progress lives on the branch

A later session resumes from the branch, not from this conversation. Each checklist item lands as its own commit whose subject names the criterion, so `git log` is the progress record. Decisions go in the branch's **logbook**: once the branch exists, keep it as logbook's steps 1–2 say, with `--phase` naming the checklist item (`item 2`) or `verify`. This section's questions and stop rules still decide when the run stops, step 5's reviews stand in for its verifier, and the reply for its Present step.

**Resuming.** Look for this issue's branch: a local or remote branch with the issue reference in its name, or the head branch of an open pull request linked to the issue (trackers.md's Existing PR row). If there is one, check it out and resume it as handoff's Resume steps say, then continue from the first automated criterion without a passing committed test; an item whose committed test now fails is that criterion, not a stop. A branch the caller set up for this run, with no commits past the base, is where you build, not a branch to resume.

### 1. Find, read, and gate

Reach the tracker as the top of this file says. When nothing reaches it, ask the user to paste the issue with its comments and links, and say which checks that leaves to them (blockers, status).

Read the whole issue, with its comments: they can amend the scope, and the latest word from a maintainer wins. Read every spec, ADR, design, or doc it links, and every file it names.

Stop before anything else when:

- **No acceptance criteria**, or none a person could check ("make it clearer", "clean up X"): `NEEDS_CONTEXT`. Say what's missing and propose criteria you'd use, each checkable, so the author is one edit from a startable issue. Don't build on your own proposal: what gets built is the author's call.
- **No way to verify**: no test runner and no observable outcome you or a person could check. `NEEDS_CONTEXT`, saying what would make it checkable.
- **Not one branch of work**: the issue is closed or done; say so and ask which issue to take. An issue that turns out to be a parent moves to [Several issues](#several-issues).
- **Someone else's**: it is assigned to anyone but the user or the account your tracker tool is signed in as. Ask whether to take it over.

Done when you hold the criteria, the scope (in and out), and every linked doc and named file.

### 2. Check the ground

- **Dependencies.** Every issue this one is blocked by (its Dependencies section, "after #n" or "depends on PROJ-7" in the text, and the tracker's native blocked-by links) must be closed or done, with its work merged into the base: a merged PR (found the way trackers.md finds an existing one, filtered to merged) or commits on the base carrying its reference. An open one is `BLOCKED`, naming it. One closed as won't-do or cancelled may have left its work undone: the drift check below settles whether the code has it.
- **Drift.** Check each thing the issue assumes (a file, function, behavior, data shape, documented decision) against the up-to-date base. Where they disagree, stop with `NEEDS_CONTEXT` and this report:

  ```text
  Expected: <what the issue says, quoted>
  Found: <what the code or docs say, with file:line>
  Why it matters: <what building it as written would break or miss>
  How should I proceed? <the options, your recommendation first>
  ```

- **Pattern.** Find the code most like what you'll write (a sibling module, handler, or test) and read it: that's the shape to copy. Note the test layout and naming.

Done when dependencies are merged, every assumption holds, and you hold the pattern.

### 3. Questions, then the checklist

Read the issue as its toughest reviewer would: criteria that conflict, outcomes it leaves open (empty input, a limit exactly hit, an error path), scope edges, backward compatibility. Ask everything in one round through the question tool, your recommendation first on each, and wait. Ask only what changes what gets built; what the code or docs already settle is yours to settle. No real questions means no questions. With no one to answer (a headless run), end `NEEDS_CONTEXT` with them.

Then write the checklist, in the order the work builds on itself. Each criterion maps to exactly one check:

- **Automated**: the test that proves it (file and test name), or for config, docs, and wiring the narrowest command that does (a build, a typecheck, running the command).
- **Manual**, only when nothing automated can prove it (real devices, a third-party account, production data, visual judgment): the steps a person takes, and why.

Add the issue's definition-of-done items. Done when every criterion has its check.

### 4. Build, one item at a time

**Claim the issue** before the first commit, so others see it's taken: assign it to the account your tracker tool is signed in as (the agent's own account where it has one, else the user's), as trackers.md's Assign row shows. Already the user's or yours, it's claimed. Claiming sets the assignee only: leave the issue's status to the tracker's integration unless the user or repo asks you to move it. If the tracker refuses the assignment or has none (a plan file), say so in the reply and carry on.

Follow implement through its step 3 to build the checklist test-first, the checklist as its test list, on the branch the caller set up or on a new one from the base, named the repo's way with the issue reference in it (the bare key, like `PROJ-118`, where the tracker links branches by key, or a plan file's task ID). Step 5 below takes the place of implement's step 4. When an item is green, commit only the files you changed, the commit subject naming the criterion (after the task ID, for a plan file).

- **Copy the pattern.** Add an abstraction (a base class, a helper module, a dependency) only when nothing existing fits, and record why as a logbook decision.
- **Exactly the issue.** Subtraction (deleting code the change leaves unused, in the change's path) is part of the work; record each deletion as a logbook decision. Other extras go in Follow-ups. A change the criteria don't need is a stop (below).
- **Keep the checks honest.** Never skip, disable, delete, or loosen a test, lint rule, or type check to get green: no `.skip`, no `eslint-disable`, `@ts-ignore`, `# type: ignore`, or `#[allow]`, no lowered thresholds or coverage, no expected value changed to match the output, no `--no-verify`. An existing test the issue makes wrong is updated as that item's red step and listed under Deviations; anything else red is a bug in your change.

Done when every automated item has its passing test committed, or a stop rule fired.

### Stop rules

A precise stop beats a branch built on a guess. When one fires, leave the branch at its last green commit, report, and end with the status.

| Trigger | Report | Status |
| --- | --- | --- |
| The issue and the code or docs disagree | the drift report (step 2) | `NEEDS_CONTEXT` |
| A breaking change (public API, schema, config, CLI, behavior other callers rely on) or a change outside the issue's scope | the change, why the criteria need it, the options with your recommendation | `NEEDS_CONTEXT` |
| The same failure after two different attempts | the exact error, each attempt and why it failed, your best hypothesis, and an offer of [diagnose](../../diagnose/SKILL.md) to find the cause | `BLOCKED` |
| A dependency isn't merged | the issue, and its open PR or branch if it has one | `BLOCKED` |

An attempt is one hypothesis, changed and run; rerunning the same thing is not a second attempt. A small ambiguity the code settles is not a stop: decide it and record it in the logbook.

### 5. Verify

1. **Full verification.** Rerun every baseline check on the final tree through the logbook's `run`; a run from earlier in the session doesn't count. Match or beat the baseline, and name any check still red.
2. **Spec review.** Read the diff from the base (`git diff <base>...HEAD`), not your memory of it, against each checklist item: **met** (its test seen passing), **not met**, or **manual**. Then look for **extra** (in the diff, not in the issue, beyond step 4's subtraction) and **misread** (built, but not what the criterion means). Not met or misread goes back to step 4; extra comes out.
3. **Quality review**, a separate pass after the spec review. Give a reviewer subagent, started as the `judge` role in [roles.md](../roles.md), the issue's reference, the base SHA and the diff command, and the repo's conventions files; ask for correctness bugs, missed edge cases, departures from the repo's patterns, dead code or leftover debugging, weak tests, and docs describing changed behavior that weren't updated, each with file:line and a confidence from 0 to 100, reporting only 80 and up and nothing that predates the branch. Tell it your commit messages and logbook entries are claims, not evidence, and that you just ran the full verification, so it reads the diff and the code around it instead of rerunning the suite. Without subagents, make the pass yourself, re-reading the diff cold. Fix confirmed findings within scope, commit, and rerun full verification; the rest become follow-ups.

Done when full verification is at or above the baseline, every item is met or manual, and the review's in-scope findings are fixed and committed.

### 6. Hand back

Leave the branch committed and checked out. When the task asks for a pull request, push and open it as a draft with [pr-open](../../pr-open/SKILL.md), a `Closes` line for the issue; otherwise the work ends at the branch. Done when `git status` is clean on the issue's branch, and the draft PR is open when the task asked for one.

**Reply:** in this shape, with Deviations and Concerns lines when there are any, each decision citing its logbook entry ID, and empty parts dropped, and end the run there:

**#27 Search results show the shelf location**, branch `27-shelf-location`, 2 commits

- [x] Each result shows its shelf code, like `B-12`: `result shows shelf code` in `test/search.test.js`
- [x] A book with no shelf says `Not shelved`: `unshelved book says so` in `test/search.test.js`
- [ ] The lobby kiosk still fits each result on one line. Manual: look at it on the kiosk (visual judgment)

Verified: `npm test` 58 passed (baseline: clean)

Decisions: the shelf code comes from the copy, not the title, since one title has copies on several shelves (`3f2a9c1e`)

Follow-ups: the empty search state has no hint text

STATUS: DONE, every automated criterion passes; the kiosk check is yours

Manual items stay unticked until the person who did them says so: you didn't do them, and a ticked box tells the reader someone did.

## Several issues

Every task ends finished on one **integration branch**.

**You own the plan, the integration branch, and the check on every result. Each task belongs to its runner, a fresh agent started as the `build` role in [roles.md](../roles.md) that follows [One issue](#one-issue) on that issue alone; route every change to a task or its code through its runner, so one set of rules governs each issue.**

Reach the tracker with the Read, Blocked by, Parent or children, and Existing PR rows of trackers.md. The tracker is the state: re-derive it every run, a "carry on" in a new session included ([make-operations-idempotent.md](../references/make-operations-idempotent.md)). With neither a tracker nor a plan file, say so before planning and offer the paths that work: file the issues on a tracker, or write a plan file in the repository, both with [create-issues](../../create-issues/SKILL.md), then plan from them; or build the tasks one at a time, each pasted in as one issue through [One issue](#one-issue).

The integration tip is **known-good** when its checks match or beat the baseline recorded for the branch. Every runner starts from a known-good tip, and every merge ends on one.

1. **Collect.** Expand the goal into issues: a parent stands for its open children, recursively, and a parent with one open child left is still a goal here. For each issue, record its State, Blockers, and Footprint as the Record an issue section of [trackers.md](../../status/references/trackers.md#record-an-issue) defines them.

   With no issue left to run, go straight to step 7's parent check. Done when every issue has all three.

2. **Plan.** Before splitting the work, write the four checkpoint items, each answered or written as "n/a: <reason>":
   - **First**: what must run first: blockers before what they block, in-flight issues before new ones.
   - **Independent**: which issues neither block one another nor share any footprint.
   - **Shared**: the state two issues would both change.
   - **Split**: the smallest safe split into runs.

   Split only on clean seams. Issues whose footprints overlap, shared state included, run one after the other, each from the tip that holds the one before; when unsure, run them in order ([separate-before-serializing-shared-state.md](../references/separate-before-serializing-shared-state.md)). Run one runner at a time by default; start runners side by side only for issues with disjoint footprints and no blocker between them. Otherwise keep the tracker's order.

   Show the plan as markdown the harness renders, shaped like this example:

   **Plan for #8 Loan reminders**, integration branch `8-loan-reminders`

   - **First**: #12 Due-date email, since #19 Weekly digest is blocked by it
   - **Independent**: #15 Reminder settings page, which shares no file with #12
   - **Shared**: #15 and #19 both change the `reminders` table migration
   - **Split**: one runner at a time: #12, then #15, then #19

   Done: #10 · Waiting outside the goal: #21 (blocked by #30)

   Building on local branches is reversible, so the run carries on past the plan without waiting for a go. When the user asked to see the plan first, end the turn at the plan and wait for their go. Done when the plan is shown, and the user's go is in when they asked to see it first.

3. **Integration branch.** Follow [workspace](../../workspace/SKILL.md) for one integration branch from the up-to-date default branch, named the repo's way after the goal; a "carry on" continues the one an earlier run made. Its baseline makes the first known-good tip. Done when the integration branch exists with its baseline recorded.

4. **Run the next ready tasks.** A task is ready when its blockers are merged into the integration or the default branch and the integration tip is known-good. For each one:
   - Give it its own worktree as workspace's Parallel agents section says, with the integration branch as workspace's base, on a branch named the repo's way with the issue reference. An in-flight issue checks out its existing branch instead.
   - Start a fresh runner with this kickoff and nothing more (`<chef>` is chef's folder, absolute); its own run does the reading, and a rerun adds what step 5 found:

     ```text
     Read <chef>/worker.md before anything else.
     Goal: <goal>. Your task: <issue link, or plan file path and task ID>, this issue alone.
     Follow <chef>/recipes/implement-issues.md, its opening and its One issue section, with <integration branch> as the base branch, on branch <branch> in <worktree path>. Leave other issues' branches alone.
     Skills you follow: <chef>/../implement/SKILL.md and <chef>/../logbook/SKILL.md, plus <chef>/../handoff/SKILL.md when you resume a branch.
     Decisions already made for it: <each, or none>.
     Before you report, merge the tip of <integration branch> into your branch and rerun the full verification.
     Open your report with PASS for DONE, ISSUES for DONE with concerns, or BLOCKED for NEEDS_CONTEXT or BLOCKED, with the evidence, and end it with the recipe's STATUS line.
     ```

   A runner started as a subagent can't reach the user, so its questions come back with `NEEDS_CONTEXT`. Put every stopped runner's questions to the user in one round, then start a fresh runner with the answers as decisions; it resumes from its branch. With no one to answer, that task and every task it blocks wait. Without subagents, follow [One issue](#one-issue) yourself for each task in turn.

   Done when every ready task has a runner and each has ended with its STATUS.

5. **Check each result** against the repository before counting it. Read what is there; the full verification stays the runner's:
   - Its branch exists, and `git log <integration branch>..<branch>` has commits whose subjects name the issue's criteria.
   - Its tests ran on the branch's tip: the branch's logbook (`show`) has a passing `run` at the tip commit with no uncommitted changes. Without one, rerun on the branch the narrowest check covering the criteria (the test file its report names).
   - The integration tip is in the branch: `git merge-base --is-ancestor <integration branch> <branch>` succeeds.

   A result missing its commits or its method goes, once, to a fresh runner briefed with the original kickoff and every decision added since, plus the first runner's report and branch. A second miss is a **gap**: report it with what the check found. A gap never counts as a pass, and the tasks it blocks wait.

   Done when every finished result is checked, rerun, or reported as a gap.

6. **Merge one at a time.** A fresh merger folds each checked result into the integration branch, one merger at a time, with this kickoff:

   ```text
   Read <chef>/worker.md before anything else.
   Goal: <goal>. Merge <branch> (<issue link>) into <integration branch> in <path>, resolving any conflict by following <chef>/../resolve-merge-conflicts/SKILL.md.
   Bar: <the baseline's checks> match or beat <baseline> on the merged tip; when they fall short, leave <integration branch> at its previous tip and report ISSUES. Leave every other branch alone.
   ```

   A merge that falls short goes back to the task's runner, fresh, with the failing check as a decision. After each merge, collect again and go back to step 4 for the tasks it made ready. More work on a merged task (review feedback, a request from the user) goes to a fresh runner with the request as a decision, on a new branch from the integration tip. If the user drops a task, name the later tasks it blocks; they wait for the user's call.

   Done when every task is merged, or waits on the user's answer, an outside blocker, or a gap. With any task waiting, the run ends here and the reply says what each one waits on.

7. **Check the whole.**
   - A fresh `judge` subagent follows [code-review](../../code-review/SKILL.md) on `<default>...<integration branch>`, with the issue links as the requirements. Confirmed findings go to one fresh runner following [implement](../../implement/SKILL.md) on the integration branch, with the findings as its requirements.
   - **Parent check.** For each parent whose children are all done (the goal's parent, a plan file included, or a nested parent found while collecting, innermost first), check each of its own criteria against the merged work, on the integration branch or, for work merged earlier, the default branch, citing the PR or file:line ([prove-it-works.md](../references/prove-it-works.md)). The verdict is **all met**, or the **gaps**, each unmet criterion listed. What happens to the parent next (closing it, filing the gaps) is the user's call.
   - Remove every worktree this run created, following [workspace's cleanup](../../workspace/references/cleanup.md).

   Done when each finding is fixed, declined with a reason, or a follow-up, each such parent's verdict is in front of the user, and no worktree from the run is left.

8. **Hand off.** When the task asks for a pull request or a ship, push the integration branch and open a draft PR with [pr-open](../../pr-open/SKILL.md), with a `Closes` line for each issue. Otherwise the work ends at the integration branch; merging it into the default branch is the user's call. Done when the integration branch holds every merged task, and the draft PR is open when the task asked for one.

**Reply:** the integration branch and each task's outcome (merged, with its branch, commits, and the check; waiting, with the question or the blocker; or a gap, with what the check found), the review's findings and what became of each, each parent's verdict criterion by criterion, follow-ups, and what the user does next, as markdown the harness renders. For example:

**#8 Loan reminders** on `8-loan-reminders`, 1 of 3 merged

- #12 Due-date email: `DONE`, checked: branch `12-due-date-email`, 2 commits naming its criteria, tests passing at its tip, merged
- #15 Reminder settings page: `NEEDS_CONTEXT`, should snoozing be per loan or per member?
- #19 Weekly digest: waits on #15, since both change the `reminders` table migration

Next: answer #15's question, and its fresh runner picks up from branch `15-reminder-settings`.
