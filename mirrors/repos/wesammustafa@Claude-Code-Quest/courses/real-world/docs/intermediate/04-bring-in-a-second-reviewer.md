# Bring in a second reviewer

<sub>**Intermediate** · Lesson 4 of 6 · about 25 minutes · Needs: [Decide what each part may touch](03-decide-what-each-part-may-touch.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-25, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can decide when a second reviewer earns its place, define a read-only reviewer that can't change anything, give it the context it needs, choose its model and effort for the job, and treat what it reports as leads you check, not verdicts you apply.

## The job

> **Theo (at the counter), Friday 13 November:** Before Saturday, can someone check the phone-order form? I'm on the phone with one hand.

Theo books each weekend phone order into a pickup slot on the back office's form, `back-office/index.html` and `back-office/app.js`, which posts it to `createOrder` in `api/orders.js`. Claude's sessions wrote most of it, and the tests in `test/orders.test.js` cover what those sessions thought of.

A reviewer that shares the writer's context tends to share the writer's blind spots. And a reviewer that's wrong and trusted is worse than no reviewer.

This lesson starts on Friday 13 November, from the kit as it stands after Lesson 3: `CLAUDE.md`, the rule for `api/`, the `add-menu-item` skill and the shared settings that keep Claude out of `.env`. Every weekend slot is still ahead.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Claude's replies, and the reviewer's reports, are its own: they depend on your words and the model, so yours may differ from the examples here.
- An editor for the lesson's files. An agent is a plain text file, so any editor opens it.

## The idea

A subagent is a helper with its own context: Claude hands it a job, it works on its own, and it reports back. It never sees the conversation that wrote the form, only the job Claude passes it and the files it reads. That fresh context is what you're paying for.

So first, a question: Theo wants the phone-order form checked before Saturday, and Claude's sessions wrote most of the back office. How should it be checked? Asking the session that wrote it to check its work tends to confirm what it wrote: it has the same files in mind and the same assumptions. A reviewer on every change to the project costs time and usage, and a line in Sam's notes doesn't need one. What earns its place is a separate reviewer, with fresh context, for what Theo and the customers rely on.

A finding is a lead. The one to act on is the one a test proves: a test that fails before the fix and passes after it.

## Worked example

1. **Start Claude where the kit lives.** Start a session in the `project` folder, as you did in the last three lessons:

   ```bash
   claude
   ```

   If Claude Code asks whether you trust this folder, trust it: it's your own practice copy of the bakery's project.
2. **Define a reviewer that can only read.** Ask Claude for a subagent: `Create a project subagent called back-office-reviewer that checks a change to back-office/ or api/ for accessibility problems and for behaviour no test covers, and reports each problem with its file and line.`

   A subagent is a file in `.claude/agents/`: a description of what it does and when to use it, the tools it may use, then its instructions. Open `.claude/agents/back-office-reviewer.md` in your editor and read its `tools:` line. If it lists Edit, Write or Bash, or there's no `tools:` line, the reviewer could change what it reviews, and nobody would check its changes: leave the line out and it gets every tool the main session has, Edit included. If it lists only Read, Grep and Glob, Claude already kept it to reading. Pin that either way.

   Ask Claude to keep it to reading: `Make back-office-reviewer read-only: give it Read, Grep and Glob, nothing else. It reports, and the main session makes any change.` Its `tools:` line now lists only reading tools, such as `tools: Read, Grep, Glob`. It can read and search files, and it can't edit them or run commands, so it can't fix anything it finds.
3. **Delegate, and read what comes back.** Hand it Theo's form, naming the agent so Claude hands the job to it: `Have the back-office-reviewer check the phone-order form: back-office/index.html, back-office/app.js, the handler it posts to in api/orders.js, and test/orders.test.js.`

   The reviewer works in its own context. In an interactive session, a subagent Claude starts runs in the background by default ([Subagents](https://code.claude.com/docs/en/sub-agents#run-subagents-in-foreground-or-background)), and Claude tells you when its report is back; the hand-off shows as a row with the agent's name and a short task. If no such row appears, Claude did the review itself: ask again and name the agent. If Claude can't find the agent, restart Claude Code and try again.

   What it reports varies from run to run and model to model. Note each finding and the file and line it cites, and don't act on any yet. Sam ran a reviewer on the same form last week and kept its report in `notes/last-review.md`, with two findings:

   1. **Labels.** The quantity boxes have no labels, at line 21 of `back-office/app.js`, so a screen reader can't name them.
   2. **Pickup time.** `createOrder` in `api/orders.js` checks that the slot exists and has room, and never compares it with `now`. No test in `test/orders.test.js` sends a pickup time that has passed.
4. **Check each finding before you act on it.** Open the lines each finding in `notes/last-review.md` cites.

   - **Finding 1.** Line 19 of `back-office/app.js` opens `<label class="qty">`, and the box on line 21 sits inside it, after the item's name. A box inside its own label is named by it. **That reviewer was wrong**: it read the box and not the label around it.
   - **Finding 2.** `createOrder` refuses a slot that doesn't exist (line 45) and a full one (line 50), and never compares the slot with `now`. No test sends a slot that has passed. **The finding may be right**, and a test can prove it.

   Open the lines your own reviewer cited the same way, and give each of its findings the same treatment.

   Act on the finding a test can prove, and prove it first: `Add a test to test/orders.test.js that a pickup time that has passed is refused, and run npm test so we see it fail. Then make createOrder in api/orders.js refuse it, and run npm test again.`

   The first run should fail on the new test: an order for a slot that has passed is saved instead of refused. That failure is the proof finding 2 needed. If it passes, the test doesn't show the finding: ask Claude why. If Claude asks whether a pickup at exactly the current time counts as passed, answer it. `createOrder` is given `now`: the fix should compare with it, not with the computer's clock. The second run passes. A test written after the fix may pass for another reason, and you'd never know.

   What you just did: opened the line each finding cites, left the wrong one alone, and proved the right one with a test before changing the code.

## Your turn

The evidence changes: your own change, and you choose how the reviewer runs.

1. **Give the reviewer what it needs.** In your own words, have the back-office-reviewer check your change. It can only read, so it can't run `git diff` itself: have the main session hand it the diff, and say it must not change anything. What it reports varies: treat each finding as a lead. If `git diff` prints nothing, the fix is already committed: hand it `git show` of that commit instead.
2. **Choose the reviewer's model and effort.** The reviewer reads a diff, the handler and its tests, and reports each problem with a file and line, which you open anyway. The main session does the harder part, deciding what to change. Effort is how long the model thinks before it answers. So what should the reviewer run on? The most capable model at maximum effort only gets slower and uses more of your plan: reading a short diff against its tests doesn't get better with more thinking. Whatever the main session uses works, and it's the default, but it's more than this job needs. A smaller, faster model at normal effort fits: the job is narrow and checkable, and you check its findings anyway. Ask Claude to set it, for example to `haiku`.

   Normal effort means no `effort:` line. From v2.1.317, the session's level reaches a reviewer only on the session's model, so on haiku the reviewer runs at haiku's own level; before that, it runs at the session's level. Type `/effort status` to print the session's level; plain `/effort` opens a slider to change it. Then type `/model`: the picker marks the model this session runs, and that is the session's setting, not the reviewer's. Press `Esc` to leave it alone, because the main session decides what to change. `/model haiku` here would move this session to haiku, and make it the default for new sessions.

   If the reviewer's file already names the smaller model you chose, it's set. The next review runs on that model: a smaller one answers faster and uses less of your plan.
3. **Decide on each finding, and record why.** For each finding in `notes/last-review.md`, and any other your reviewer reported, write one line in `notes/review-log.md`, in your editor: the finding, **acted on** or **not acted on**, and the line or the test that decided it. If you chose sonnet for the reviewer, say why in the log too.
4. **Put the reviewer in the procedure.** Make the review part of the skill, so Sam gets it without remembering to ask: the `add-menu-item` skill's last step hands the diff to `back-office-reviewer`, and treats what it reports as leads.

## Check

The Lesson's check reads seven things:

- `.claude/agents/back-office-reviewer.md` may only read: its tools are Read, Grep and Glob
- a test of the reviewer's finding, a pickup time that has passed, fails before the fix and passes after it
- `npm test` passes
- the reviewer runs on a smaller model: its `model:` is haiku or sonnet
- `notes/review-log.md` records each finding: the labels not acted on, the pickup time acted on, each with the line or test that decided it
- every change to the form in `back-office/` is one the log says was acted on: no fix goes in that a finding and its check didn't decide
- the add-menu-item skill hands the diff to back-office-reviewer and treats what it reports as leads

The check runs the tests you added or changed twice: on the project with every other file as this lesson started, where a test of the finding must fail, and on the project as it is now, where it must pass. A test that passes both times never showed the finding. It reads your files and runs your tests, not a record of the reviewer's runs.

What only you can judge: whether each decision in the log is right. Put each line beside its finding in `notes/last-review.md` and the line or the test it cites: does it say what you claimed?

<a id="on-your-own-computer"></a>
## On your own project

1. Ask Claude to create or change a subagent, or edit its file yourself: project agents live in `.claude/agents/`, personal ones in `~/.claude/agents/`. Claude Code picks up an agent file you add or edit within a few seconds, with no restart. `/agents` prints a reminder of the same.
2. Ask for it by name ("have back-office-reviewer check ...") for a predictable run. Claude also hands a job to an agent on its own when the request matches the agent's description.
3. A reviewer with `tools: Read, Grep, Glob` can't run `git diff`, so the main session runs it and passes on what it prints. Give the reviewer the diff, not the whole project: it reads the files around each change itself.
4. `model:` accepts aliases such as `haiku`, `sonnet` and `opus`, or `inherit` for the main conversation's model. `effort:` sets how long it thinks, from `low` to `max`, where the model supports it.
5. `/usage` shows what the session used; on Pro, Max, Ultra, Team and Enterprise plans it includes a breakdown of what counts against your plan limits.

See [Create custom subagents](https://code.claude.com/docs/en/sub-agents), [Model configuration](https://code.claude.com/docs/en/model-config) and [Manage costs](https://code.claude.com/docs/en/costs).

## Technical detail

| Item | What it does | How to verify | Failure case |
|---|---|---|---|
| `.claude/agents/<name>.md` | a subagent with its own context, instructions, tools and model | its hand-off shows as a row with its name | a vague description makes Claude's own choice to delegate unpredictable; name the agent for a reliable run ([Subagents](https://code.claude.com/docs/en/sub-agents)) |
| `tools: Read, Grep, Glob` | limits it to reading and searching | ask it to edit: it can't | leave `tools` out and it gets the main session's tools; give it Edit "to fix what it finds" and nobody checks its fixes |
| `model: haiku` | a cheaper, faster model for a narrow job | the `/usage` breakdown | a subagent gives you a fresh pair of eyes, not a smarter answer ([Best practices](https://code.claude.com/docs/en/best-practices)) |
| Effort (`effort:` in the agent file) | how long Claude thinks, from `low` to `max` per model; with no line, from v2.1.317 a subagent on another model doesn't take the session's level; before that, it does | `/effort status` prints the session's level, not a subagent's | `max` can overthink a simple job; "think hard" in a prompt is ordinary text ([Model configuration](https://code.claude.com/docs/en/model-config)) |
| `/model`, typed in the session | the model this session runs, not a subagent's; with no argument it opens the picker, where Enter saves your default for new sessions and `s` changes this session only | `/status` names the model in force | the reviewer keeps the `model:` line in its own file whatever the session runs; a switch mid-session recomputes the whole request, so the next turn is slower ([Commands](https://code.claude.com/docs/en/commands), [Prompt caching](https://code.claude.com/docs/en/prompt-caching)) |
| A test before the fix | proves a finding: it fails on the code as it was, and passes after the change | run it before you change the code | a test written after the fix can pass for another reason, such as an order for a day with no slots, and never show the finding |
| Background subagents | a subagent Claude starts runs in the background unless configured otherwise | `/tasks` | edits most subagents make aren't restored by `/rewind`; this reviewer can't edit ([Checkpointing](https://code.claude.com/docs/en/checkpointing)) |
| `/code-review` | Claude Code's own review of a code change | its report | it knows nothing of the bakery's rules; this lesson's reviewer reads `CLAUDE.md` and the tests first ([Code review](https://code.claude.com/docs/en/code-review-local)) |

The Lesson's check reads the agent file as Claude Code reads it: its name and description, and a `tools:` line with reading tools only. It runs your tests itself, and never reads a record of the reviewer's runs.

The Desktop app's Code tab and the VS Code extension use the same agent files. In claude.ai there are no subagents: the same move there is a new chat given only the diff, the files it touches and your checklist, so it reviews without the conversation that wrote the change.
