# Model and effort, one variable at a time

<sub>**Intermediate** · Optional lab · about 20 minutes · Needs: [Intermediate index](README.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-25, not yet re-run in a real session</sub>

**Optional engineering lab.** This is the experiment behind Intermediate lesson 4, Bring in a second reviewer, where you pick a reviewer's model and effort. No core lesson or capstone depends on it, so you can skip it. It asks you to read a test's error, a data file and a skill file, and explains each one as you meet it.

## Goal

By the end of this lab you can find out why a weak answer was weak before reaching for a bigger model, change one setting at a time, and give a routine skill cheaper settings than the session's.

## The job

> **Sam:** The slot list crashed on Saturday's orders and Claude's answer was useless.

The back office lists each pickup day's slots from `data/slots.json` and the orders in `data/orders.json`, through `slotsFor` in `api/slots.js`. On Friday the phone-order form wouldn't take a pickup at 12:00, after Saturday's last slot, so the order went into the data by hand, and the slot list stopped loading. Sam kept a copy of that data in `test/fixtures/late-order/`, and `test/late-order.test.js` lists Saturday's slots from it and fails. When Sam asked Claude why, its answer blamed a missing `await`. The project also has a `changelog` skill, which writes one line in `CHANGELOG.md` for a change, and it runs on the biggest model at high effort. Your notes go in `notes/slot-crash.md`. This lab starts from its own copy of the repository, so your files from earlier lessons don't carry over.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Claude's replies are its own: they depend on your words, the model and the effort, so yours may differ from the examples here.
- Git and Node.js, and an editor for the lesson's files. See [On your own project](#on-your-own-project).

## The idea

When an answer is weak, find out why before you change anything. An answer that never mentions the data it crashed on was missing context, not intelligence. A bigger model given the same missing evidence guesses with more confidence, and more thinking about the wrong input is still about the wrong input. Fix the input first. Change one setting only if the answer is still weak, and compare against the same goal.

The model sets the capability Claude starts with, and effort is how long it thinks. A skill's `model:` and `effort:` lines apply while that skill runs, then the session's settings come back. So a routine skill, such as a one-line changelog entry Sam reads before the commit, can run smaller and cheaper, and a hard one can think longer.

Claude's answers vary from run to run, so this lab changes one thing at a time against the session's default, and compares real answers.

## Worked example

1. **Decide first, then see what you're running.** Sam's Claude blamed a missing await for the crash, but its answer never mentions the orders the slot list crashed on. Decide what you change first. Then start a session in the `project` folder:

   ```bash
   claude
   ```

   If Claude Code asks whether you trust this folder, trust it. Type `/status`: its Status tab lists the model this session runs. Your account may run another model: this lab's baseline is Sonnet at medium, and Your turn step 2 measures the changelog skill against it. Then type `/effort status`: it prints the effort in force. Plain `/effort` opens a slider to change it, and `/model` opens the model picker. Don't change the default: this lab compares every setting against it.
2. **Diagnose before escalating.** Sam asked with the error alone:

   ```text
   npm test fails with TypeError: Cannot read properties of undefined (reading 'taken') in slotsFor. Why? Don't edit anything.
   ```

   Claude's answer to Sam is in `notes/sams-first-answer.md`: read it. `test/late-order.test.js` lists Saturday's slots from Sam's copy of the data, and fails with that error. Open the line Sam's answer cites, line 29 of `api/slots.js`, and read it: is the `await` missing? The line already awaits the orders: a plausible answer alone is not evidence. Now give Claude the orders it crashed on with `@`, and ask again, on the same model and effort:

   ```text
   @test/fixtures/late-order/orders.json is the data test/late-order.test.js reads. Why does slotsFor crash on it? Cite the order and the line, and don't edit anything.
   ```

   Open the order Claude cites, or else the fixture's last order, JSB-1029, and read its pickup slot. Then look for that slot in `test/fixtures/late-order/slots.json`. If Claude's answer still doesn't name an order, it hasn't read the file: check the `@` path and ask again, still without changing the model.

## Your turn

1. **Write down what fixed the answer.** In `notes/slot-crash.md`, under its heading, write what Claude needed to see and what it found there: the file you added with `@`, the order's pickup time, and the function the error came from. Sam asked why Claude's answer was useless: the notes answer it, so the next weak answer gets context before a bigger model.
2. **Give the changelog skill less.** In `.claude/skills/changelog/SKILL.md`, change `model: opus` and `effort: high` so the skill costs less than the lab's baseline, Sonnet at medium: a smaller model, and a lower effort.
3. **Get the entry at the new settings.** Read the diff with `/diff`: it lists every file this session changed, with the lines added and removed. Then run `/changelog`: the skill now runs at the settings you gave it. Read the entry it writes against the diff: does it say what changed, and nothing the diff doesn't do? If it doesn't, correct it yourself in `CHANGELOG.md`.
4. **Commit the skill, its entry and the notes together.** Ask Claude to commit the changelog skill, its entry and your notes as one commit. If Claude asks before committing, say yes.

## Check

The lab's check reads four things:

- `notes/slot-crash.md` names the fixture Claude needed, its 12:00 order and `slotsFor`
- the changelog skill's `model:` and `effort:` cost less than the lab's baseline, Sonnet at medium, as a routine job needs
- one commit holds the changelog skill's change, its entry and your notes
- a fix to the code, if you made one, leaves every test passing

If the check names a file, correct what its line says, then press Check again.

What the check can't see: whether the smaller model wrote a worse entry. Compare it against the diff yourself.

What only you can judge: would the notes tell Sam why Claude's first answer was useless?

## Try it elsewhere

- **Workplace:** your team runs a weekly status summary on the most expensive model. Run it once on a smaller one and compare; keep the cheaper one if nothing important is lost.
- **Student:** a flashcard-making prompt and an essay-feedback prompt: which deserves more effort, and why?
- **Software:** a commit-message helper versus a bug investigation: set each one's skill frontmatter.

<a id="on-your-own-computer"></a>
## On your own project

Ask about the crash twice on the same model: once with the error alone, once with the fixture added with `@`. Then ask with the error alone on a bigger model, and compare the three answers. Run `/changelog` on the same change twice: once with the skill at `model: haiku` and `effort: low`, once at `model: opus` and `effort: high`. Compare the two entries against the diff, and note how long each took. Keep the cheaper settings unless the entry got worse.

## Technical detail

| Item | What it does | Verify | Failure case | Reference |
|---|---|---|---|---|
| `/model`, typed in the session beside `/effort`, with aliases such as `default`, `best` (from v2.1.321 the same as `opus`; before that, the model `fable` resolves to, where Fable is available), `sonnet`, `opus`, `haiku` and `opusplan` | picks the session's model: with an alias it also saves your default for new sessions, and with no argument it opens the picker, where `s` on a row changes this session only | `/status`, or the picker's marked row | switching mid-session rebuilds the prompt cache, so the next turn costs more; on some providers an alias resolves to an older model | [Model configuration](https://code.claude.com/docs/en/model-config) |
| `/effort`, `low` to `max` | how long Claude thinks; typed with a level it sets one, with no argument it opens a slider | `/effort status` prints the level in force | `max` lasts only for the session and is "prone to overthinking" | [Model configuration](https://code.claude.com/docs/en/model-config) |
| `ultrathink` in a prompt | deeper effort for one turn | the word shows in rainbow colors in the terminal prompt (and in VS Code's chat box from v2.1.316) | "think hard" is ordinary text, not a setting | [Best practices](https://code.claude.com/docs/en/best-practices#change-the-model-and-effort) |
| `@` and a file's path in a prompt | includes that file in your message, so Claude's answer can rest on it | the file appears as attached, and Claude cites a line of it | over the read limit, it isn't included whole | [Common workflows](https://code.claude.com/docs/en/common-workflows) |
| `model:` and `effort:` in a skill's frontmatter | the settings while that skill runs | the status line during the skill's turn | the session's settings return after it | [Skills](https://code.claude.com/docs/en/skills) |
| `/diff` | shows the session's uncommitted changes | the file list matches what you asked for | a file you didn't ask for: press `Esc` earlier, or ask Claude to put it back | [Commands](https://code.claude.com/docs/en/commands) |

## Go further

- [Model configuration](https://code.claude.com/docs/en/model-config): aliases, effort levels and where each setting applies.
