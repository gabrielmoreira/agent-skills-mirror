# Choose how to split the work

<sub>**Advanced** · Lesson 1 of 6 · about 25 minutes · Needs: [Advanced index](README.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can tell independent work from dependent work, pick the cheapest way to run it (one session, subagents, parallel sessions, a saved workflow, a scheduled run or an agent team), and decline parallelism that costs more than it saves.

## The job

> **Nadia (owner, Juniper Street Bakery), Monday 30 November:** From December we have a second oven, and gift boxes go online. Can it be ready by Friday?

The second oven starts on Tuesday 1 December, and online Christmas pre-orders open at 09:00 on Friday 4 December. Before then there are five jobs:

1. Raise each Christmas Eve slot from 12 orders to 20, in `data/slots.json`, with the tests that read it.
2. Audit every endpoint for missing validation: the five requests `api/index.js` routes, `GET /api/days`, `GET /api/slots`, `GET /api/orders`, `POST /api/orders` and `GET /api/stock`.
3. Add gift boxes to the order page, the back office and the kitchen list. The back office has sold the pastry gift box since November; the kitchen list still counts a box as one item, not as the six pastries inside it, and the order page doesn't offer it.
4. Fix the order page's heading, which says "Chirstmas".
5. Schedule the prep report, `node jobs/prep-report.js`, for the evening before each pickup day.

Whatever you split, write down how each job ran and why in `notes/split.md`, so Sam and Theo can see what was decided.

This lesson starts with the bakery's repository as the Intermediate kit left it, plus online ordering: the order page `website/order.html`, the kitchen list in `kitchen/`, the jobs in `jobs/`, the bounded runner in `run/`, and the 70 Christmas Eve phone orders in `data/orders.json`. The kit's `CLAUDE.md`, settings, guard, reviewer and `KIT.md` are in place. Your own Intermediate work stays in the Intermediate lessons.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Claude's replies, its subagents and what they cost are its own: they depend on your words, so yours may differ from the examples here.
- Node.js, and an editor for the lesson's files. Later, a project of your own with a few jobs of different sizes: something to read in several places, something that touches several files that depend on each other, and something small.

## The idea

Before you split work, map what each job reads and changes. Work that reads only its own files and changes nothing can run at the same time; work that needs another part's result waits for it. Parallel where independent, sequential where not.

Splitting always costs something. Subagents give you "parallelism or a fresh pair of eyes ... but not a smarter answer," and their cost is "mostly tokens" ([Best practices](https://code.claude.com/docs/en/best-practices#know-what-subagents-cost)). Pick the cheapest way that fits each job, and say no to the rest.

## Worked example

1. **Map what each job reads.** First, decide: the audit reads each of the five endpoints in `api/` for missing validation, and changes nothing. What can run at the same time? The five reads don't depend on each other and change nothing, so they can all run at once. A fix waits for the finding it fixes. Then start Claude in the `project` folder. The kit's own settings, guard and reviewer load from the project folder, so that is where Claude starts. If Claude Code asks whether you trust this folder, read the dialog: it's your practice copy of the bakery's project, so accept it.

   ```bash
   claude
   ```

   Press `Shift+Tab` until the status bar reads `⏸ plan mode on`, so nothing is edited while you look. If `Shift+Tab` does nothing, press `Alt+M` instead. Then ask: `Nadia's five jobs for Friday: raise each slot to 20 orders, audit every endpoint for missing validation, add gift boxes to the order page, the back office and the kitchen list, fix the Chirstmas typo, and schedule the prep report. For each, list the files it reads and changes, which jobs depend on another's changes, and how you'd run it. Don't change anything yet.` You should see five jobs: the audit reads five handlers and changes nothing, and the gift boxes' three parts all use `lib/menu.js`. Claude also says how it would run each; you weigh that in this Lesson's Your turn.
2. **Compare the ways to run it.** Six ways Claude Code can run work, compared for the audit:

   | Way | What it costs here | For the audit |
   |---|---|---|
   | One session, in order: Claude reads each endpoint, then the next | It uses the least, and the main conversation fills up with five handlers | Reasonable: the baseline the others are compared with |
   | Subagents as parallel readers, one per endpoint, each reporting back. A subagent is a helper Claude starts, with a conversation of its own | It uses more, you wait less, and the main conversation stays short | Best fit: the five reads don't depend on each other and change nothing |
   | Parallel sessions, each in its own worktree, a separate copy of the folder | The most setup, and a merge afterwards | Refuse: it pays only when sessions would edit the same files at once, and nothing collides here |
   | A saved workflow, a script that runs many subagents in stages | You write it and read it first | Refuse: it pays for a job too big for one conversation, not for five reads |
   | A scheduled run, Claude on a timer with nobody watching | It costs something every time | Not for a one-off audit; it fits a job that comes back, as the prep report does every evening |
   | An agent team, a lead session with teammates that message each other and share a task list | Each teammate is a whole Claude Code session, so it uses significantly more than one session | Refuse: each reader only reports back, and none needs to argue with another |

   Small, mechanical and the same everywhere: one session is cheapest and easiest to check. Helpers that only report back are subagents; helpers that have to argue with each other are an agent team, which "use significantly more tokens than a single session" ([Agent teams](https://code.claude.com/docs/en/agent-teams)).
3. **Run it: five readers, one per endpoint.** Plan mode stops Claude writing anything, and this step writes the readers' findings to `notes/split.md`. Press `Shift+Tab` until the status bar reads `⏵⏵ auto mode on`; if it never appears, your account or your organisation's settings don't offer it ([Permission modes](https://code.claude.com/docs/en/permission-modes)), so stop at `⏵⏵ accept edits on`. Then send: `Audit the five endpoints in api/ for missing validation: one read-only subagent per endpoint, all at once, each reading its own handler and the tests that cover it. Change no code. When all five are back, write each endpoint's finding to notes/split.md.` If Claude runs them in the background, your prompt stays free; if it waits for them, its answer comes when all five are back. These readers only read. A subagent's edits are mostly not undone by rewinding the conversation, so when one edits, you check its files yourself. Type `/tasks`: it lists background work in the session, including subagents that have finished ([Commands](https://code.claude.com/docs/en/commands)). If Claude ran its readers in the foreground, they may not be listed: its answer says how many it started. Then type `/usage`: it shows this session's cost and, on a plan, what counts against your limits. Note what the audit spent, for your cost line.
4. **Check the result, not the summary.** A summary can be wrong: the handler is what decides. Open `notes/split.md` in your editor: what do the readers say about `POST /api/orders`? Then open `api/orders.js` and find where `createOrder` reads each line. Then, in another terminal, in the `project` folder, one line finds every place the handlers mention a quantity:

   ```bash
   grep -n quantity api/*.js
   ```

   `grep -n` prints each line that holds the word, with its file and line number. One line prints, where `createOrder` copies each line's quantity into the order: nothing checks it. If the readers named this gap, you now know from the file that they were right; if they missed it, you found it yourself. More than one line means Claude changed a handler: run `git diff api/` and read what it did.

## Your turn

The jobs change size. You triage two suggestions Claude might make, run the rest the way you'd defend, then write down how each job ran and why.

1. **Triage: a one-word fix.** Say Claude suggests a saved workflow for the "Chirstmas" typo, so the fix can run again next time. Choose how to run it. Small and mechanical: one session is cheapest and easiest to check.
2. **Triage: three parts, one set of rules.** Say Claude proposes three subagents at once for the gift boxes, one each for the order page, the back office and the kitchen list. Choose what you do. All three use the box rules in `lib/menu.js`, and the kitchen list's totals must match what the order page sells. Parallel tools don't make dependent work independent: run it in order, in one place.
3. **Run the rest.** Raise each slot from 12 orders to 20 for the second oven, with the tests that read it; fix what the audit found in `POST /api/orders`, with a test; add the gift boxes to the order page, the back office and the kitchen list; and fix the "Chirstmas" typo. In your own words, ask Claude to do these four jobs the way you'd defend. For example: `Raise each slot's capacity to 20 and update the slot tests. Make POST /api/orders refuse a quantity that isn't a whole number from 1 to 20, with a test. Then do the gift boxes in this session, one part after another: the kitchen list and prep report first, then the order page, then check the back office. Fix the Chirstmas typo directly. Run npm test at the end.`
4. **Read what it changed.** Open what Claude changed and read it before you accept it. Look for these: `kitchen/list.js` counts a gift box as the six pastries inside it, and `website/order.js` offers the box with every allergen inside it. If either is missing, ask Claude to fix it.
5. **Write it down.** Then write it down in `notes/split.md` in your editor: for each of Nadia's five jobs, how it ran and why, and one line on what the split cost. The audit's findings are already there, from its readers. For the prep report you only choose how it would run: this Lesson schedules nothing.

## Check

The Lesson's check reads nine things:

- each of Nadia's five jobs has its pattern and its reason in `notes/split.md`
- the audit has a finding, or "nothing missing", for each of the five endpoints
- the cost line is there
- each slot takes 20 orders in `data/slots.json`
- `POST /api/orders` refuses a line whose quantity is 0, negative or not a whole number, and saves one of 1
- the kitchen list counts a gift box as its six pastries
- the order page offers the gift box with every allergen of what it holds, and no free-from claim
- the order page's heading says "Christmas"
- `npm test` passes, with a test for the quantity check

It runs the project's code only in a copy of the folder. It reads the patterns against what each job needs: the audit by parallel readers, the gift boxes one part after another (in this session, or by one subagent that does the parts in order, as long as the reason says why), the typo and the slots in this session, and the prep report on a schedule.

What the check can't see is which helper ran each part: it reads your files, not your session. Claude's answer, and `/tasks`, show the subagents it started.

What only you can judge: could Theo read `notes/split.md` and say why the gift boxes didn't run in parallel?

<a id="on-your-own-computer"></a>
## On your own project

On a project of your own:

1. Ask for subagents in plain words, such as "one read-only subagent per endpoint", or define a named one in `.claude/agents/` and Claude can choose it from its description. The kit's `back-office-reviewer` is one. Most subagents Claude starts run in the background.
2. After a run that used subagents, `/usage` shows their share of the session ([Costs](https://code.claude.com/docs/en/costs)). The breakdown by subagent is on the Pro, Max, Ultra, Team and Enterprise plans.
3. A run on a timer is a scheduled task. `/schedule` saves a cloud scheduled task, which runs on a fresh clone of your repository, so it sees only what you've pushed, and it needs a Claude subscription ([Automate work with scheduled tasks](https://code.claude.com/docs/en/routines)). A script that must run on your own files, such as the bakery's `run/run.sh`, can instead be started each evening by your own machine's scheduler, such as `cron`. Either way, each run costs a run, every time.
4. Parallel sessions are a different thing: in the terminal, `claude -w <name>` starts a session in its own worktree ([Worktrees](https://code.claude.com/docs/en/worktrees)). **Agent view** (`claude agents`), one screen for many background sessions, is a research preview ([Agent view](https://code.claude.com/docs/en/agent-view)). None of these jobs needed either.
5. **Agent teams** "are experimental and disabled by default" ([Agent teams](https://code.claude.com/docs/en/agent-teams)). To try one, set `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS` to `1` in your shell, or under `env` in your settings file, then describe the team you want. Teammates start only in an interactive session, not in a `claude -p` run.
6. A command Claude is running can go to the background too: press `Ctrl+B` while it runs, twice in tmux, and `/tasks` lists it beside the subagents ([Interactive mode](https://code.claude.com/docs/en/interactive-mode#background-bash-commands)). Work in the background keeps spending while you are not typing.

## Technical detail

| Mechanism | What it does | How to verify | Failure case | Reference |
|---|---|---|---|---|
| A subagent you ask for | runs a task in its own context and returns a summary | a `●` line for each one; `/usage` lists them | most subagents' edits aren't restored by `/rewind`: check their files yourself | [Subagents](https://code.claude.com/docs/en/sub-agents) |
| `/tasks` | shows the background work of the session you are in, subagents that have finished included | one row for each run, with whether it is still working | it covers this session only, and background work keeps spending while you are not typing | [Commands](https://code.claude.com/docs/en/commands) |
| `claude -w <name>` | a session in its own git worktree | `git worktree list` shows it | a fresh checkout lacks gitignored files and installed dependencies | [Worktrees](https://code.claude.com/docs/en/worktrees) |
| A dynamic workflow | a script that runs many subagents in stages | `/workflows` shows it running | token-heavy for a small job | [Workflows](https://code.claude.com/docs/en/workflows) |
| `/schedule` | saves a cloud scheduled task: a prompt Claude runs on a schedule, in the cloud | `/schedule list` shows the task | it runs on a fresh clone of your repository, so it sees only what you've pushed, and each run draws on your plan | [Automate work with scheduled tasks](https://code.claude.com/docs/en/routines) |
| An agent team | a lead session and teammates, each its own Claude Code session, with a shared task list and messages between them | the agent panel below the lead's prompt lists them, though subagents show there too | experimental and off by default; `/resume` and `/rewind` don't bring back in-process teammates | [Agent teams](https://code.claude.com/docs/en/agent-teams) |
| `/usage` | the session's estimated spend, split by what used it | the subagents' rows | the dollar figure is a local estimate | [Costs](https://code.claude.com/docs/en/costs) |
