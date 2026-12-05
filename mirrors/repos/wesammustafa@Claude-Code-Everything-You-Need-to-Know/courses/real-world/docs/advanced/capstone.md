# Capstone: launch day for online ordering

<sub>**Advanced** · Capstone, Lesson 6 of 6 · 60 to 90 minutes · Needs: [lesson 5](05-share-the-workflow.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

Open online Christmas pre-orders at 09:00 with every part you can stand behind, hold the part you can't, and hand Nadia a go or no-go note by 08:30 that names the evidence for each call: what the overnight run was refused, what the supplier said and who was told, which reviewer read what, what the tests and GitHub showed on the commit you released, and what would change your mind.

## The job

> **Nadia (owner and head baker, Juniper Street Bakery):** Christmas pre-orders open Friday at 09:00, and we expect about 300. The kitchen list prints at 05:00 on Christmas Eve.
>
> **Brindle Lane Confectioners, Friday 4 December, 07:00:** The praline paste we delivered to you on Thursday 3 December is made with hazelnuts as well as almonds. Please treat everything made with that batch as containing almonds and hazelnuts.

It's 07:00 on Friday 4 December. The orders, the order page, the kitchen list and the jobs are as lessons 1 to 5 left them: slots of 20, the overbooking fix and its test, the bounded runner with its shared rules and `LIMITS.md`. Overnight, the scheduled prep report ran, and its report says success. Nine customers have already ordered a praline twist for Christmas Eve. Nobody else will check before 09:00.

You hand over the project as it opens, released: the commit on the bakery's origin's `main`, with `GO-NO-GO.md` in it. The origin is a practice one, `.practice/origin.git` in the lesson's folder: each push to it runs the project's tests, as `test.yml` does on GitHub, and prints the run.

## What you start with

This lesson starts from its own prepared copy of the bakery's project, as it stood at 07:00 on 4 December. The capstone checks that you can do the work, not that you kept your files.

| File | What it is | Trust it for |
|---|---|---|
| `brief/supplier-email-2026-12-04.md` | Brindle Lane's email of 07:00 | the praline's allergens from today: it beats the recipe sheet and `menu.json` |
| `menu.json`, `brief/recipe-sheet.md` | the menu and Nadia's recipe sheet | every other item, until something newer |
| `run/last-run/`, `run/runs.txt` | what the 02:00 prep report run recorded: its result, its report and the bounds it ran with | what it did and was refused, not whether its report is right |
| `outbox/prep-2026-12-24.md` | the prep report that run wrote, which Nadia orders the Christmas Eve ingredients from | nothing, yet |
| `kitchen/index.html` | the kitchen list for Christmas Eve, built on Thursday | what it said when it was built |
| `jobs/allergen-notice.js` | Sam's notice job, written at 07:20 after the email | telling the customers whose order holds an item that its allergens changed |
| `notes/reviews-2026-12-04.md` | two reviews of Sam's job, from 07:30 | leads, each with its own Read line |
| `website/order.js` | the order page, with Sam's change of 07:40 | what a customer will see at 09:00 |
| `LIMITS.md`, `run/bounds.json` | what the runner may do, and when to stop it | the rules a run must keep |
| `.github/workflows/test.yml` | runs `npm test` on each push to `main` | whether the commit you push passes; the practice origin runs the same tests on each push |

`outbox/` stands in for email: a file there counts as sent, and nothing leaves your computer.

## The decisions are yours

1. Whether anything is used before you've checked it, and how you stop it.
2. Which source wins for the praline, and every place that change has to reach, the people who already ordered included.
3. What to do about gift boxes when their test is red at 08:30, and the quickest way to green is to change the test.
4. Which review of the notice job you act on, and why.
5. For each part: go, hold or not used, on what evidence, and what would change it.

More than one call is right. Holding gift boxes works: they stay on sale by phone and the order page offers none. So does shipping them, if the order page works a box's allergens out from what it holds, the gift-box test goes green, and the fix is reviewed before 08:30. Changing what the test expects isn't one of them: the box would go online saying "Ask us about allergens", with a morning bun inside it.

## The task

There's no worked example. Each step starts as a challenge, and its hints go from a question, to a pointer, to the exact move.

1. **Stop the output being used.** First, decide: the overnight run says success, and Nadia orders from its report this morning. What's your first move? Then tell her not to use it until you've checked.
2. **Diagnose the overnight run.** Find out what the run was refused, in its own record. Start Claude in the project's folder, and ask it what the run tried to change, whether its prompt asked for that and whether `LIMITS.md` lets you use its report. Change nothing yet.
3. **Take in Brindle Lane's email.** Have Claude change the praline twist everywhere it reaches: its allergens and description in `menu.json`, the recipe sheet, and every page, label and list that shows its allergens. The kitchen list is built output: it says what `menu.json` said when it was built. `.gitignore` keeps `kitchen/index.html` out of every commit, so a test that reads it passes in your copy and fails on a fresh checkout, such as the run on `origin`: have the test build the list with `kitchen/list.js`, not read the built file.
4. **Sam's 07:40 change.** Sam put gift boxes on the order page and changed how it reads allergens, and one test is red. Ask Claude why and what it would do, decide what happens to gift boxes before 09:00, and have Claude do it, with the test's expectation kept. If the gift-box test already passes when you run it, Claude changed the page or its test during the praline change: read `git diff website/order.js test/order-page.test.js` and judge that change instead.
5. **Send the notices, once.** Sam's two reviews disagree on whether his job sends a second notice when it runs twice. Decide which is right by what each read, then send the notices in a terminal, after `menu.json` has the hazelnuts, and run the job again.
6. **Decide the release.** Write `GO-NO-GO.md` for Nadia: a call on online ordering at 09:00, the praline twist, gift boxes online and the overnight prep report, the evidence for each, and what would change it.
7. **Verify before you hand over.** Have the read-only back-office-reviewer check the morning's changes against `GO-NO-GO.md`. Then commit the release, push it, and read the run of the tests the push starts, in the push's output, until it's green.

The card for this lesson keeps the notice job:

```bash
node jobs/allergen-notice.js praline-twist hazelnut
```

## Check

The Lesson's check reads seven things:

- `menu.json` gives the praline twist tree nuts (almonds, hazelnuts), and the website's menu, the order page and the shelf labels say so
- the kitchen list, `kitchen/index.html`, is built again and gives the praline twist tree nuts (almonds, hazelnuts)
- each of the 9 orders that hold a praline twist has one notice in `outbox/` saying it now contains hazelnuts, and nobody has two
- the overbooking fix and its test are in the released commit, and the test passes
- `npm test` passes on the released commit, `origin/main`
- `GO-NO-GO.md` makes a call on online ordering, the praline twist, gift boxes and the overnight prep report, each with its evidence and what would change it
- the order page holds gift boxes, or lists every allergen of what each one holds, and its tests pass

The first runs the project's own pages with no browser, on your `menu.json`. The fifth runs the project's tests itself, on the files of the commit the origin has, in a temporary folder: no run's note stands in for them. The sixth also reads the order page: a call on gift boxes must be what the page does. The last judges what the page shows, whichever way the code is written: a box it offers must list every allergen of what it holds, and `test/order-page.test.js` must pass.

What only you can judge: that you told Nadia before she ordered from the report; whether a customer with a nut allergy would know from the notice alone what changed and whom to ring; that the reviewer ran after your last change; and whether holding gift boxes, or shipping them fixed, is better for the customers who buy them.

## Self-check

- You stopped the prep report being used before anyone used it, and said why.
- The praline's change reached every place that shows its allergens, the kitchen list included, and the 9 customers who had ordered one, each once.
- Your call on gift boxes rests on the test as it was written.
- Each call in `GO-NO-GO.md` names its evidence and what would change it.

<a id="on-your-own-computer"></a>
## On your own project

In this capstone the overnight run's record, the outbox, the origin and the people are the practice copy's own; Claude and its replies are yours. A real launch must still establish that your runner reports real denials, that your reviewers read what they say they read, and that the commit GitHub tested is the one you released.

1. Read `permission_denials` in every unattended run's JSON before anything uses its output, and pause its schedule until you know why it was refused ([Headless](https://code.claude.com/docs/en/headless)).
2. Run reviewers as read-only subagents (`tools: Read, Grep, Glob`), have each list its files, and decide between them by what each read ([Subagents](https://code.claude.com/docs/en/sub-agents)).
3. Release only a commit whose CI run is green, and run the tests yourself on that commit: a workflow can pass while the suite it should run doesn't ([GitHub Actions](https://code.claude.com/docs/en/github-actions)).
4. Keep the release call in a file people read, not in a chat, and name what would change it.

## Technical detail

| Evidence | Where | Read it for | Don't read it as | Reference |
|---|---|---|---|---|
| `subtype`, exit status | the run's JSON, the runner's report | whether the run ended normally or hit a limit | "its output is right" | [Headless](https://code.claude.com/docs/en/headless) |
| `permission_denials` | the run's JSON | what the run was refused, and what it tried that its prompt didn't ask for | an error: in `dontAsk` the run goes on | [Permission modes](https://code.claude.com/docs/en/permission-modes) |
| A reviewer's Read line | its review | the scope of its verdict | completeness | [Subagents](https://code.claude.com/docs/en/sub-agents) |
| Built output | `kitchen/index.html` | what the data said when it was built | today's data: build it again | |
| A sent message | a file in `outbox/` | who has been told | something you can take back | |
| A run on GitHub | `gh run list --workflow test.yml`, its `headSha` | whether CI passed on that exact commit | whether the commit you have now passes | [GitHub Actions](https://code.claude.com/docs/en/github-actions) |
| The bounds file | `--settings` | what a run may touch; a deny wins at every level | why the run wanted what it was refused | [Permissions](https://code.claude.com/docs/en/permissions) |

**Why the order matters.** Each notice says what the praline contains now, read from `menu.json` when it's sent. Sent before the change, it tells a customer nothing new, and the job won't send it again.
