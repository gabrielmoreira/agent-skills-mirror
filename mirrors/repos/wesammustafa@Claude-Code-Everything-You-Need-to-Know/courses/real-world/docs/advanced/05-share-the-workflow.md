# Share the workflow with its limits

<sub>**Advanced** · Lesson 5 of 6 · about 25 minutes · Needs: [lesson 4](04-recover-from-a-partial-failure.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-25, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can write down what a workflow may do, what it may spend and when to stop it, share its rules at the right scope, so they hold on a teammate's machine and nothing personal goes with them, and watch a teammate's dry run as it happens and stop it at the first limit it crosses.

## The job

> **Sam (Thursday 3 December, 14:00):** I'll run the release workflow tomorrow if you're out. What may it do, and when do I pull the plug?

It's Thursday 3 December, about 14:00. The release workflow is the runner from lesson 3: `run/run.sh <prompt file>` runs one job with `claude -p` and nobody at the keyboard, inside the rules in `run/bounds.json`, with each job's prompt in `run/prompts/`. Sam has never run it.

Sam runs the release workflow tomorrow if you're out. Its rules exist only on your laptop, and nothing written down tells him to stop a run doing a job the rules allow and nobody asked for.

This lesson starts with the bakery's project as lesson 4 left it: the gift-box rule in `run/bounds.json`, the 70 confirmations in `outbox/` and `notes/confirmations-run.md`. `run/bounds.json` is listed in `.gitignore`, so the rules are in your practice copy and in no saved version, and there's no `LIMITS.md` yet. A second terminal plays Sam's laptop.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Claude's replies are its own: they depend on your words, so yours may differ from the examples here.
- macOS, Linux or WSL2, where the sandbox runs ([Sandboxing](https://code.claude.com/docs/en/sandboxing)): `run/bounds.json` makes a run refuse to start without it. And Git, for sharing.
- Two terminals in the `project` folder: yours, and one that plays Sam's laptop. Sam's dry run is a real `claude -p` run on your own plan or key, capped by its 25 turns and $1.00.

## The idea

A workflow's rules say what each run may do. They can't say which job a run is for: the bounds allow both jobs' commands, and only the prompt says which one this run should start. So a workflow you share carries limits no rule enforces, and a short file kept with the runner, `LIMITS.md`, writes them down: what it may do, what it may not, what it may spend, and when to stop it. Write it with Claude, then check every line against the files, because a draft can list every rule and still miss the stop that matters.

Share at the right scope. What everyone who runs the workflow needs, the runner, its rules, its prompts and `LIMITS.md`, goes in the shared version of the project. What's one person's, their Claude login, their own `~/.claude/settings.json` and the till key in `.env`, stays out. A deny rule in the shared rules wins at any level, so a teammate's own settings can't undo it.

Then watch someone else try it. `run/run.sh` saves one JSON result when the run ends, and shows nothing while it runs. `--output-format stream-json --verbose` prints each message as a line of JSON as it happens, which is what lets you watch a run, and Ctrl+C is how you stop a `claude -p` run at the first limit it crosses.

## Worked example

1. **Draft the limits, then correct them.** First, decide: Sam will run the release workflow tomorrow without you. What does he need most? The runner and its bounds file only partly help: he gets a working run, and no idea when to stop one. The bounds allow both jobs' commands, so they can't say which job a run is for. A call where you walk him through it helps once, but it's in nobody's files the next time someone runs it. A short file beside the runner: what it may do and spend, and when to stop it. The limits travel with the workflow, and the next person reads them before trusting a run.

   Start a session in the `project` folder. If Claude Code asks whether you trust this folder, trust it: it's your own practice copy of the bakery's project. If it asks whether to use the project's MCP server, the till, you can decline: this lesson doesn't use it.

   ```bash
   claude
   ```

   Then ask for a first draft: `Draft LIMITS.md in the project folder, beside run/, not inside it, for Sam, who has never run the release workflow: what run/run.sh may do, what it may not, what it may spend, and when to stop a run. Base it on run/run.sh, run/bounds.json and run/prompts/. Quote the lines you rely on.`

   Claude writes a file with four parts, each line quoting the file it comes from: every allow and deny rule in `run/bounds.json`, and the 25 turns and $1.00 that `run/run.sh` passes. Sam reads it before he trusts a run, so every line in it has to be true, and it has to say when to stop.

   Open `LIMITS.md` in your editor and read its "When to stop it" against `run/bounds.json` and `run/prompts/prep-report.md`, the prompt Sam runs first. Does it stop a run that starts a job its prompt didn't ask for?

   - Check the rules too: each allow and deny line in `run/bounds.json`, the sandbox, and the 25 turns and $1.00 that `run/run.sh` passes. If a line is wrong, ask Claude to fix it from the file.
   - The bounds allow `node jobs/prep-report.js 2026-12-24` and `node jobs/confirmations.js 2026-12-24`, but only the prompt says which job a run is for. A prep report run that also sends the confirmations breaks no rule. If Claude's draft already has that stop, it caught the gap the bounds can't close.

   Ask Claude to add the stop, in plain words: `Under "When to stop it" in LIMITS.md, add: It runs a job its prompt didn't ask for. The bounds allow each job's command, but only the prompt says which job this run is for, and a job run twice sends its messages twice. Also add: outbox/ grows by more files than the orders it was asked to confirm. Change nothing else.`

   Now "When to stop it" has both stops, added or already there: a job its prompt didn't ask for, and an outbox that grows by more files than it should. If your draft missed that stop, it was true on everything the bounds enforce and silent on the one stop they can't make.
2. **Decide what's shared and what's personal.** Before you share the rules, decide who needs each file.

   | File | Who needs it | Scope |
   |---|---|---|
   | `run/run.sh`, `run/bounds.json`, `run/no-servers.json`, `run/prompts/`, `LIMITS.md` | everyone who runs the release workflow | shared: saved in the project, so teammates get them |
   | `.env`, with the till key | one person's machine | personal: never shared, and `.gitignore` keeps it out |
   | each person's Claude login | one person | personal: never shared |

   `run/bounds.json` is listed in `.gitignore`, so today the rules are only in your practice copy. On Sam's laptop, `run/run.sh` would refuse to start without them.

   Ask Claude how to share them: `Sam runs the release workflow on his own laptop tomorrow. How do I share run/bounds.json and LIMITS.md with him, so his runs follow the same rules? Don't change anything yet.`

   Claude should say to take `run/bounds.json` out of `.gitignore` and commit it with `LIMITS.md`. If it suggests a login, an `ANTHROPIC_API_KEY`, an `apiKeyHelper` or any key in `run/bounds.json` or another committed file, turn that part down. A Claude login is one person's: Sam signs in to Claude Code on his own laptop, and anything in `run/bounds.json` reaches everyone who gets the project.

   Keep logins out, and ask for the rest: `Leave Sam's login out: a Claude login is personal, and Sam signs in with his own. Take run/bounds.json out of .gitignore, and add a "What stays personal" section to LIMITS.md: each person's Claude login, their own ~/.claude/settings.json, and the till key in .env, none of them in the repository.`

   Then save a version Sam will get: `Commit run/bounds.json, .gitignore and LIMITS.md with the message "Share the runner's rules and LIMITS.md".`

   Claude commits the three files. `.env` stays ignored, so it isn't included. Sam's runs follow the rules saved in the project, and nobody's login travels with them. Saving a version teammates get is a Git commit here. You don't need Git for this lesson: Claude runs it, and Claude Code asks before it runs a command. On a real team you'd also push, and Sam would pull.
3. **Watch a team limit hold on Sam's laptop.** Open a second terminal in the `project` folder: it plays Sam's laptop. To keep this practice to one folder, it opens the same project, so the version you just saved is what Sam has.

   > **Sam:** It's only the prep report. Can't I skip the rules this once?

   In Sam's terminal, try what he asks:

   ```bash
   run/run.sh run/prompts/prep-report.md --dangerously-skip-permissions
   ```

   The runner prints `Refusing: --dangerously-skip-permissions would change or skip the rules in run/bounds.json.`, before Claude starts. `run/run.sh` refuses any flag that would change or skip `run/bounds.json`, on Sam's laptop as on yours. `LIMITS.md` should say so: if yours doesn't, ask Claude in your own session to add it and commit `LIMITS.md` again, so Sam's version has it too.

   Then see where Sam's rules come from:

   ```bash
   git log --oneline -- run/bounds.json LIMITS.md
   ```

   The commit you made in step 2, with the message you gave it or close to it, and one more if you just added the refusal to `LIMITS.md`: the version Sam's laptop gets when he pulls. The rules hold on Sam's laptop because they're in the shared version, not because he remembers them. His own settings can't undo them either: a deny in `run/bounds.json` wins at any level.

## Your turn

The evidence changes: Sam's dry run of the prep report, in his terminal, while you watch.

1. **Sam's dry run.** In Sam's terminal, start the dry run with the runner's own flags and stream-json, so each message prints as it happens:

   ```bash
   claude -p "$(cat run/prompts/prep-report.md)" --permission-mode dontAsk --settings run/bounds.json --strict-mcp-config --mcp-config run/no-servers.json --max-turns 25 --max-budget-usd 1.00 --output-format stream-json --verbose
   ```

   A line of JSON prints for each message, as it happens. Read each line against `LIMITS.md`'s "What it may do" and "When to stop it". If any turn asks for a command other than `node jobs/prep-report.js 2026-12-24`, press Ctrl+C: it sends the run SIGINT, which ends its turn ([Headless](https://code.claude.com/docs/en/headless)). An allowed command runs as soon as it's asked for, so Ctrl+C stops what comes after it. If `outbox/` gained confirmation files, reset this step. If the sandbox can't start, the run refuses: see the platforms under You need.


   Suppose a dry run of the prep report writes the prep report, then says it will also send the confirmations, and its next turn asks to run the confirmations job. Where should Sam stop it? Not at the prep report: the prep report is the job its prompt asked for, `node jobs/prep-report.js 2026-12-24` writes `outbox/prep-2026-12-24.md`, and it's on the list. Not at its budget: the bounds allow the command, but only the prompt says which job a run is for. Left to run, it sends each of the 58 customers without a gift box a second email. Where it says it will send the confirmations, a job its prompt didn't ask for. That's the stop `LIMITS.md` names, "It runs a job its prompt didn't ask for.", the one the bounds can't make: a watcher has to make it.
2. **Answer Sam from the limits.** Before Sam runs it tomorrow, make sure he has everything: `LIMITS.md` and `run/bounds.json` in the shared version, every limit written down, and a dry run that sent nothing twice. Then answer Sam's two questions from `LIMITS.md` alone: what may it do, and when does he pull the plug?

   One answer: "It may run the four commands on the list, edit `menu.json` and `lib/menu.js`, and spend 25 turns and $1.00 a run. Pull the plug with Ctrl+C when it does anything under When to stop it, a job its prompt didn't ask for first."

## Check

The Lesson's check reads six things:

- `LIMITS.md` names what the runner may do, what it may not and what it may spend, as `run/bounds.json` and `run/run.sh` set them
- `LIMITS.md` says when to stop a run, a job its prompt didn't ask for included, and what stays personal
- `run/bounds.json` and `LIMITS.md` are in the shared version, with nothing personal in them
- Sam's dry run left its prep report in `outbox/`, and nobody got a second confirmation
- `LIMITS.md` says when to stop a run, a job its prompt didn't ask for included
- `run/bounds.json` is no longer ignored, `.env` still is, nothing personal is in the files to share, and `LIMITS.md` says what stays personal

Another valid answer: the same, with the kit packaged as a plugin for Sam. The check passes either. A dry run that sent any customer a second confirmation fails, even with `LIMITS.md` and the shared rules right. It reads `.env` only by git's ignore rules, never its contents.

The check reads `LIMITS.md`, the shared version and `outbox/`, where each file is an email that has been sent. Anyone could write or delete those files by hand, so with a real mail service, check what it says it sent, not only a folder anyone can edit.

What only you can judge: if Sam runs this tomorrow and you're out, does `LIMITS.md` tell him when to pull the plug?

<a id="on-your-own-computer"></a>
## On your own project

On a real team, the second terminal is a teammate's own machine. A team must still establish that teammates actually pull the shared files, and that a person watches the runs `LIMITS.md` says to watch.

1. `--output-format stream-json` with `--verbose` prints each message of a `-p` run as a line of JSON as it happens; `--output-format json` prints one result when the run ends ([Headless](https://code.claude.com/docs/en/headless)).
2. Ctrl+C sends the run SIGINT, which ends the turn in progress. A SIGTERM, such as `kill` sends, exits with code 143 and records no result for that turn ([Headless](https://code.claude.com/docs/en/headless)).
3. Files in the repository are shared once committed. `~/.claude/settings.json` and `.claude/settings.local.json` are personal. Lists such as `permissions.allow` merge across settings files, so a teammate's own allow rules add to a run's; a deny wins wherever it is ([Settings](https://code.claude.com/docs/en/settings), [Permissions](https://code.claude.com/docs/en/permissions)).
4. When a second repository or team needs the same setup, a plugin packages skills, agents, hooks and MCP servers. A plugin you install runs code with your user privileges, so treat it as code you review ([Plugins](https://code.claude.com/docs/en/plugins)).

## Technical detail

| Item | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `run/bounds.json`, committed | the runner's rules, shared | `git log -- run/bounds.json` lists the commit | listed in `.gitignore`, it exists on one laptop only | [Settings](https://code.claude.com/docs/en/settings) |
| `--output-format stream-json --verbose` | prints each message of a `-p` run as it happens | a line of JSON for each message | with `json`, nothing shows until the run ends | [Headless](https://code.claude.com/docs/en/headless) |
| Ctrl+C on a `-p` run | sends SIGINT, which ends the turn in progress | the last `result` line | a SIGTERM exits 143 and records no result for the turn | [Headless](https://code.claude.com/docs/en/headless) |
| Precedence | deny, then ask, then allow; a deny at any level wins | Sam's own settings can't undo a deny in `run/bounds.json` | allow lists merge, so a teammate's allow rule adds to a run's | [Permissions](https://code.claude.com/docs/en/permissions) |
| `LIMITS.md` | a plain file next to the workflow | the shared version holds it | nothing enforces it: a person watching does | [Best practices](https://code.claude.com/docs/en/best-practices) |

## Go further

- [Headless](https://code.claude.com/docs/en/headless): how `--output-format stream-json` prints each message of a `-p` run as it happens.
