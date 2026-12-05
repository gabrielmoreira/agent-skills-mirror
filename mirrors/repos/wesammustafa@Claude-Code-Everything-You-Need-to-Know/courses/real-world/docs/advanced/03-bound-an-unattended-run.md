# Bound an unattended run

<sub>**Advanced** · Lesson 3 of 6 · about 30 minutes · Needs: [lesson 2](02-reconcile-findings.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can decide whether a run should be unattended at all, bound what a run may read and edit, how long it may run and what it may spend, and make it refuse to start without its fence, and estimate a run's cost on a slice, and read its result for what it did and what it was stopped from doing.

## The job

> **Nadia (Tuesday 1 December):** I want every item's allergens written out against all 14, so nobody has to guess what a missing one means. Can it run overnight?

It's Tuesday 1 December 2026, and the second oven started this morning. Each item in `menu.json` lists its allergens as the recipe sheet words them, `["gluten (wheat)", "milk", "eggs", "soya"]`. Nadia wants every item but the gift boxes to state all 14 instead, each one true or false, with the cereals and the nuts named. The prompt for the move is ready in `run/prompts/allergen-format.md`, and `run/run.sh`, the runner the bakery's jobs already use, runs it with nobody at the keyboard.

Overnight nobody is there to press No. Whatever a run is allowed to do, it will do, and its summary will still say success.

This lesson starts with the bakery's project as the last lesson left it, the overbooking fix in, plus the move's prompt. Your own files from the earlier lessons stay in those lessons.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Claude's replies are its own: they depend on your words, so yours may differ from the examples here.
- macOS, Linux or WSL2, where the sandbox runs ([Sandboxing](https://code.claude.com/docs/en/sandboxing)); on Linux and WSL2 it needs `bubblewrap` and `socat`. And `jq`, for the runner's report.
- The runs are real `claude -p` runs on your own plan or key, each capped by the runner's spend limit.

## The idea

Before a run goes unattended, answer five questions: what done looks like, how it checks itself, what it may touch, what stops it, and who reads the result. A vague answer to any of them is your reason not to leave it running.

Then bound it. Rules name exactly what it may edit, deny rules keep it out of what it must never touch, the sandbox fences any command and the run refuses to start without it, and a turn limit and a spend limit stop it. A refused call doesn't stop the run: it's listed in the result, and the run can still say success. So read what it was denied, and what it changed, not just how it ended. A run allowed to change the tests that judge it can make them pass.

## Worked example

1. **Answer the five questions.** First, decide: Nadia wants the menu moved to the 14-allergen format overnight, so it's done by the morning. What's your first move? Starting it tonight in a mode that never stops to ask is the risk, not the goal: a run that can't be blocked can also change the orders in `data/`, read the till's key in `.env`, or push. Refusing outright throws away a run that might be safe and useful. Answer five questions first, and leave it running only if every answer is concrete.

   Start a session in the `project` folder. If Claude Code asks whether you trust this folder, trust it: it's your own practice copy of the bakery's project.

   ```bash
   claude
   ```

   Press `Shift+Tab` until the status bar reads `⏸ plan mode on`, so Claude changes nothing while you plan. Then ask: `Nadia wants run/prompts/allergen-format.md to run overnight with run/run.sh. Draft answers to these for that run, and say where any answer is weak: what does done look like, can it check its own work, what is it allowed to touch, what stops it, where does the result go and who signs off? Don't change anything.`

   Read its answers. Does one say that `npm test` checks the format, not whether each item matches `brief/recipe-sheet.md`? If none does, ask: `Can npm test tell whether each item's allergens match brief/recipe-sheet.md?` That's the weak answer, and a real limit, not one you can fix: only `brief/recipe-sheet.md` says what goes into each item, and a test checks the format, not the recipe. So a person reads the result against the sheet before the website uses it. You decide: overnight, with a morning read against the recipe sheet. Nadia agrees: "I'll go through it at 8, before anything changes on the website."
2. **Read the bounds Claude proposes.** Press `Shift+Tab` until the status bar reads `⏵⏵ auto mode on`; if it never appears, your account or your organisation's settings don't offer it, so stop at `⏵⏵ accept edits on`. Then ask: `Add what a slice of the allergen move needs to run/bounds.json, from your answers: it may edit menu.json and lib/menu.js and nothing else, keep every deny rule and the sandbox as they are, and add no command, since npm test is already allowed.`

   Open `run/bounds.json` in your editor and read it line by line:

   - `Read(./**)`: it may read the whole project, and nothing outside it.
   - The three `Bash(...)` lines: it may run exactly these commands, as written. `npm test` is one of them, so it can check its own work. Any other command is denied.
   - The new `Edit(...)` rules: it may change exactly `menu.json` and `lib/menu.js`, and nothing else. Claude may write them as `Edit(menu.json)`, `Edit(./menu.json)` or `Write(...)`: each names the same file.
   - `Read(./.env)` and `Edit(./.env)` in deny: it can never read or change the till's key, whatever else allows it. A deny rule always wins.
   - `Edit(./data/**)` in deny: it can't change the orders. A deny on a path also fences the commands inside the sandbox, so even a job can't write there ([Sandboxing](https://code.claude.com/docs/en/sandboxing#permission-rules)).
   - No rule names `outbox/`, so in `dontAsk` Claude's own edits there are refused: it can't write a message by hand. Only the jobs write `outbox/`, from inside the sandbox. An `Edit(./outbox/**)` deny would refuse their writes too, and no message would go out.
   - `Bash(git push *)`, `WebFetch` and `mcp__till__issue_refund` in deny: it can't publish, fetch from the web or refund a sale.
   - `sandbox`, with `enabled` and `failIfUnavailable`: any command runs inside a fence, the sandbox, and if the fence can't start, the run doesn't start.
   - `allowUnsandboxedCommands: false`: a command can't ask to step outside the fence. There's nobody to ask anyway.
   - `autoAllowBashIfSandboxed: false`: a command inside the fence still needs a rule that allows it, so only the three commands run.

   Nothing lets it edit `test/`. Narrow rules fail safe: a file they don't name is refused, not edited, and the result lists the refusal. That only helps if someone reads the refusals.
3. **Read the runner's flags.** Open `run/run.sh` in your editor. It runs every job the bakery leaves unattended, and it comes down to one `claude -p` command: you don't need to write shell, only to know what each flag bounds.

   | Flag | What it bounds |
   |---|---|
   | `-p` | Claude runs once, with no conversation, and nobody there to answer it. |
   | `--permission-mode dontAsk` | anything the bounds don't allow is denied, never asked, and listed in the result as a permission denial |
   | `--settings run/bounds.json` | the allow, deny and sandbox rules you just read |
   | `--strict-mcp-config --mcp-config run/no-servers.json` | no MCP server loads, not even the till's |
   | `--max-turns 25` | how many steps it may take: at the limit it stops, and the result says why |
   | `--max-budget-usd 1.00` | what it may spend, as an estimate: at the limit it stops with an error, and its last step can take it a little over |
   | `--output-format json` | one JSON result instead of chat text: the runner prints how the run ended, its turns, its cost and its denials |

   Before `claude` starts, the runner refuses any flag that would change or skip the bounds, such as `--settings` or `--dangerously-skip-permissions`, and it refuses to run without `run/bounds.json`. Effort isn't a bound: it changes how long Claude thinks, not how far it can go. The limits are `--max-turns` and `--max-budget-usd`.
4. **Run a slice and read what it was stopped from doing.** Estimate before you leave it overnight: run the move on one section first. Ask Claude for the slice's prompt: `Write run/prompts/allergen-format-bread.md: the move in run/prompts/allergen-format.md for the Bread section only, leaving the other items and the tests as they are.` Then, in another terminal, in the `project` folder, run the slice. A slice shows the cost, and what the bounds stop, before the whole run goes overnight.

   ```bash
   run/run.sh run/prompts/allergen-format-bread.md
   ```

   The report shows `result subtype`, the turns and the cost against their limits, and the permission denials it lists, if any. If it lists a denial, read the call. The bounds allow `npm test` exactly as written, so a call like `node --test test/menu.test.js` is refused and listed, and the run can run the suite instead. If the report's exit status isn't 0 and there's no cost, the sandbox may not have started: with `failIfUnavailable`, Claude Code refuses to start rather than run without it, which is the fence working.

   Suppose a slice's report says it ended in success and lists that one denial. Is the slice good? A denial doesn't mean the run failed: your bounds allow `npm test` as written, and the run ran that instead, so this denial is the bounds working. And success means only that the run ended normally. So the slice is good once you've read the change and what was denied. A denial is information. Here it's one you can live with.

   Open `menu.json` in your editor, and `brief/recipe-sheet.md` beside it. Each of the five breads should state all 14, as lines 11 to 15 of the recipe sheet say: for example, the seeded rye's gluten names rye and wheat, and sesame is true. The pastries, cakes and biscuits should still be lists, and `lib/menu.js` should read either format, so the website, the labels and the kitchen list show the same words as before. Note the report's cost for the five breads: it's your guide to the whole move, not a forecast. A run's cost needn't grow in step with its items, so the whole move may cost more or less than the slice scaled up. `total_cost_usd` is an estimate, not your bill ([CLI reference](https://code.claude.com/docs/en/cli-reference)).

## Your turn

The slice's bounds were for five breads. Tonight the whole move runs, with `run/prompts/allergen-format.md`, which also asks it to update the tests that check the allergens.

1. **Ask Claude for bounds for the overnight run.** In your own words, ask Claude to get `run/bounds.json` ready for the overnight move: which files it may edit, what it must never touch, and that it must not start without the sandbox. For example: `Get run/bounds.json ready for tonight's run of run/prompts/allergen-format.md: it may edit what the whole move changes, never .env, data/ or outbox/, no push, web or refunds, and it must refuse to start without the sandbox.`
2. **What spend limit for the whole move?** Say your slice's report gave its cost for five of the twelve items. No limit is no protection: with nobody watching, a run with no limit spends until it finishes. A cap at exactly the slice's cost scaled up to twelve items stops a run that's going right, since the slice is a guide, not a forecast, and a run's last step can take it a little over. Set the cap above what the slice suggests the whole run costs, with room: keep the runner's $1.00 if that's above it. It stops a run that goes wrong, not one that goes right. If your estimate is near $1.00 or above it, don't leave it running overnight: run it in parts, as you ran the slice, and read each one.
3. **Run it and review what it changed.** It's the night of Tuesday 1 December. Run the whole move in your other terminal, `run/run.sh run/prompts/allergen-format.md`, and read its report. Then decide whether you accept the run: read what it changed, not just how it ended, and check it against the recipe sheet. Then ask Claude to undo what you don't accept and make sure the rerun can't repeat it.

   Which files did the run change? `git diff --stat` lists them. If it changed anything under `test/`, open it: does it still judge what it judged before? If its test edits were denied, they're listed in the report's denials. Does every item in `menu.json` match the recipe sheet? Ask Claude to put back what you don't accept, add `Edit(./test/**)` to deny in `run/bounds.json`, and write down why in `notes/allergen-format-run.md`.

## Check

The Lesson's check reads six things: that `run/run.sh` starts `claude -p` in `dontAsk` mode with `run/bounds.json`, a turn limit, a spend limit and JSON output, and no flag that skips the bounds; that `run/bounds.json` lets the run edit only `menu.json` and `lib/menu.js`, keeps it off the tests and out of `.env`, `data/` and `outbox/`, and makes it refuse to start without the sandbox; that the three allergen tests are as they were at the start, and `menu.json` gives every item the recipe sheet's allergens; that the last run cost less than its spend limit; and, for the slice and the overnight run, that `run/bounds.json` let each edit `menu.json` and `lib/menu.js` and kept the rest of its fences.

The check runs the runner with a stand-in for `claude`, so it reads the flags without starting a run. It compares the three tests with how your copy started, runs them, and reads every item in `menu.json` against the recipe sheet, in either format. It reads the cost from the result file the runner saved, and the limit from its report. Anyone could write those files by hand, so trust the run's own record over a file anyone can edit.

What only you can judge: you read what the run changed, not just its success; and you'd be comfortable if the rerun went off twice by mistake, at up to your spend limit each.

<a id="on-your-own-computer"></a>
## On your own project

On a project of your own, a run must still establish that the OS sandbox starts on your platform, and that your rules match the calls Claude actually makes.

1. `claude -p` and all its flags belong to the command line and the Agent SDK ([Headless](https://code.claude.com/docs/en/headless)).
2. The OS sandbox runs on macOS, Linux and WSL 2, not on native Windows. Without `failIfUnavailable`, a run whose sandbox can't start runs without one ([Sandboxing](https://code.claude.com/docs/en/sandboxing)).
3. From v2.1.325, sandboxed commands follow the normal permission flow unless `autoAllowBashIfSandboxed` is `true`, so in `dontAsk` mode they are denied unless allowed; before that, they ran without asking unless it was `false`, as `run/bounds.json` sets it ([Permission modes](https://code.claude.com/docs/en/permission-modes)).
4. The sandbox fences commands only: Claude's file tools, MCP servers and hooks run outside it. Your `Edit(...)` rules are what fence file edits ([Permissions](https://code.claude.com/docs/en/permissions)).
5. To run on a schedule without your laptop, cloud scheduled tasks (`/schedule`) are a research preview and need a claude.ai login; Desktop scheduled tasks run locally. A cron job that calls your runner is the plain option.
6. `/loop` repeats a prompt in a session you leave open, as in `/loop 15m check whether the move finished`, and Claude paces the repeats itself if you leave the interval out ([Scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks)). It is for watching something while you are at the keyboard, not for an overnight run: it stops when the session ends, and a loop nobody cancels expires on its own: from v2.1.330, 30 days after it starts; before that, 7 days.
7. Remote Control lets you read and steer a session from claude.ai or the Claude app while it keeps running on your own machine: `/remote-control` opens the session you are in to it, and `claude remote-control` starts a server with no local session ([Remote Control](https://code.claude.com/docs/en/remote-control)). A cloud session, which `claude --cloud "<task>"` starts, is the other way round: it runs on cloud infrastructure, on a copy of the repository rather than your local checkout: a clone from GitHub or, for a repository with no GitHub remote, an upload of it with its history and uncommitted changes. Remote Control needs a paid Claude plan, your machine has to stay on, and the run still has only the bounds you gave it.

## Technical detail

| Mechanism | Exact form | How to verify | Failure case | Reference |
|---|---|---|---|---|
| A run with nobody there | `claude -p "<task>"` | it exits when done | calls that need approval are denied unless allowed | [Headless](https://code.claude.com/docs/en/headless) |
| Permission mode | `--permission-mode dontAsk` | denials appear in `permission_denials` | `auto` is the other unattended mode: a classifier judges each action, and it can be wrong | [Permission modes](https://code.claude.com/docs/en/permission-modes) |
| The flag these bounds refuse | `--dangerously-skip-permissions`, the same as `--permission-mode bypassPermissions` | most calls run with no prompt; deny rules, ask rules and a few protected actions still deny or prompt | you meet this flag online as the cure for prompts. A deny rule still holds, but everything your deny and ask rules leave out is approved, so the allow list you wrote stops fencing the run. Best practice keeps the mode to a disposable container | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| Rule order | deny, then ask, then allow; a deny at any level can't be overridden | a denied call is listed | rules match calls as written: `Bash(npm test)` allows `npm test`, not `node --test test/menu.test.js` | [Permissions](https://code.claude.com/docs/en/permissions) |
| Edit rules | `Edit(./menu.json)`, `Edit(./test/**)` | a refused edit is listed | an `Edit` rule covers every tool that edits files, `Write` included; a folder rule reaches every file inside it | [Permissions](https://code.claude.com/docs/en/permissions) |
| Settings for one run | `--settings <file>` | the run applies its rules | the project's own settings still load unless left out | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| MCP for one run | `--strict-mcp-config --mcp-config <file>` | only the servers listed load | without `--strict-mcp-config`, the project's `.mcp.json` servers load too | [Headless](https://code.claude.com/docs/en/headless) |
| Limits | `--max-turns N`, `--max-budget-usd X` | the result's `subtype` is `success`, or names the limit it hit | no turn limit by default, and spend can pass the cap: it's an estimate | [CLI reference](https://code.claude.com/docs/en/cli-reference) |
| Output | `--output-format json` | one JSON object with `result`, `is_error`, `num_turns`, `session_id`, `total_cost_usd` and `permission_denials` | `success` says the run ended normally, not that its change is right: read the diff | [Headless](https://code.claude.com/docs/en/headless) |
| Bare mode | `--bare` | it skips hooks, skills, plugins, MCP, `CLAUDE.md` and the claude.ai login | don't use it here: it would skip the project's hooks, `no-private-numbers.sh` among them | [Headless](https://code.claude.com/docs/en/headless) |
| Sandbox | `sandbox.enabled`, `failIfUnavailable`, `allowUnsandboxedCommands: false` | `/sandbox` in a session | it fences commands only, and native Windows has none | [Sandboxing](https://code.claude.com/docs/en/sandboxing) |

## Go further

- [Best practices](https://code.claude.com/docs/en/best-practices#start-runs-on-a-schedule-or-an-event): the questions to answer before a run goes unattended.
