# Decide what Claude should remember

<sub>**Intermediate** · Lesson 1 of 6 · about 25 minutes · Needs: [Intermediate index](README.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-25, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can decide which instructions belong in project memory and which don't, keep project memory short and true, load a rule only where it matters, check what a session actually loaded, and prove that a fresh session follows memory without being told.

## The job

> **Sam (the second developer):** Every session I re-explain that prices are whole pence and allergens come from `menu.json`, and Claude still adds 0.10 and 0.20 as decimals.

You can see what Claude remembers today: nothing, because there's no `CLAUDE.md`. Sam's notes for the week, `notes/this-week.md`, mix the rules Sam keeps repeating with facts that will be wrong by Monday, and record what last week's decimals did to an order of a paper bag and a cake box: 0.30000000000000004.

This lesson starts from the bakery's launched website and the first back office, on Friday 13 November, with Theo's 28 phone orders for the weekend in `data/orders.json`.

## You need

- Claude Code, installed and signed in as in [Beginner lesson 1](../beginner/01-start-and-check.md). Claude's replies are its own: they depend on your words, so yours may differ from the examples here.
- An editor for the lesson's files. Memory files are plain text, so any editor opens them.

## The idea

Memory is read by every session, including Sam's. A true rule there saves Sam explaining it. A stale fact there misleads every session after Monday, silently.

Rules that hold every week go in memory. Facts that change come from the files, where Claude reads the current version.

For each line, ask: does this hold every week, and can Claude not find it by looking?

## Worked example

1. **Start Claude where the project lives.** First, a question: three lines of Sam's notes are candidates for the memory that every session here reads. "This week's special is chestnut and sage focaccia, Saturday only." "Prices are whole pence everywhere in the code, so 520 means £5.20." "Theo works Tuesday to Saturday, 06:30 to 14:30." Which belong there?

   Only the second. All three are true this week. The special and Theo's shifts change by Monday, and a session that remembers them will use them when they're wrong. The special is this week's alone: next week's sessions would still offer focaccia. Facts that change come from the files, where Claude reads the current version. Memory is for what holds every week.

   Start a session in the lesson's `project` folder:

   ```bash
   claude
   ```

   If Claude Code asks whether you trust this folder, trust it: it's your own practice copy of the bakery's project.
2. **See what Claude already remembers.** Type `/memory`. It lists where this project's memory files go, your own and the project's, the ones that don't exist yet included. There's no project memory yet, `./CLAUDE.md`. If it shows a user memory of yours, `~/.claude/CLAUDE.md`, or auto memory, that comes from your own setup and loads in every project: this lesson leaves it alone. A new session here starts knowing none of the rules Sam keeps explaining. Press `Esc` to close the list.

   Open `notes/this-week.md` in your editor and read Sam's notes for the week. Two lines go stale by Monday: the special and Theo's shifts. Three hold every week: whole pence, allergens from `menu.json`, and `npm test` before a change is done. The 0.30000000000000004 line is why the pence rule matters: as decimals, 0.10 and 0.20 don't add up to 0.30.
3. **Let Claude draft the project memory, then cut it.** Type `/init`. It reads the folder and drafts a `CLAUDE.md`: a starting point to cut, not a file to keep as it is. If Claude asks before it writes the file, choose **Yes**. Open `CLAUDE.md` in your editor and read each line: does this hold every week, and can Claude not find it by looking? Your draft may not have every line below: judge the ones it has.

   | Line | Keep? | Why |
   |---|---|---|
   | The tour of the folders | Cut | Claude can see the folders. Every line in memory costs attention in every session. |
   | Prices are whole pence | Keep | It holds every week, in every part of the project. |
   | Allergens come from `menu.json` | Keep | It holds every week. |
   | Run `npm test` before a change is done | Keep | It holds every week. |
   | The commands | Keep | Short, and true every week. |
   | This week's special | Cut | Wrong by Monday. |
   | Theo's shifts | Cut | Wrong by Monday, and every session would repeat them. |

   Then tell Claude: `Save CLAUDE.md with only the rules that hold every week: prices are whole pence and only formatPrice turns them into pounds, allergens come only from menu.json, and run npm test before you say a change is done. Keep the commands. No specials, no shifts and no folder tour.` Open `CLAUDE.md` again: a few lines, each one true every week.
4. **Prove a fresh session follows it.** Claude Code reads `CLAUDE.md` when a session starts, so test it in a new one. Type `/exit`, then `claude` again. Ask, without mentioning any rule: `what should the chestnut loaf's price, £4.60, look like in menu.json?`

   The prompt said nothing about pence. With `CLAUDE.md` loaded, the rule is in the session from its first message. Claude may still open `menu.json` to confirm, and a session without memory might work it out from there too, since its prices are all pence: memory is what carries the rule to parts of the project where no file shows it. Claude's answer should give `460`, not `4.6` or `4.60`.

## Your turn

Sam has four more notes they want Claude to just know.

1. **Load a rule only where it matters.** Sam's note on the request handlers, `notes/handlers.md`, is for `api/` alone: take the time from `now`, read and write `data/` only through `api/store.js`, keep an order's total from `orderTotal`, give every refusal an `error` Theo can read out at the counter, and test every change. That matters only when Claude works on a request handler. In `CLAUDE.md` it would load for the website's pages too. In your own words, ask Claude to put Sam's rules for the request handlers in a rule file under `.claude/rules/` that loads only for files in `api/`.
2. **Sort the other three notes.** Running `npm test` before a change is done is already in `CLAUDE.md`. Where should "I like answers as bullet points" go? A personal preference goes where only that person's sessions read it. `CLAUDE.local.md` stays out of the shared files. `CLAUDE.md` is shared: you'd get Sam's preference too, and so would whoever works on the back office next. The rule for `api/` is about how the request handlers work, not how Claude talks to Sam. The line that the pumpkin loaf is selling out by mid-morning goes nowhere in memory: it's true this week, and it belongs in Sam's notes for the week, where Claude reads it when it matters.
3. **Check what a session loads.** Start a fresh session, with `/exit` and then `claude`, and type `/context all`: under **Memory files** is `CLAUDE.md`, which loads when a session starts. Your rule for `api/` loads later, when Claude reads, writes or edits a file its `paths:` match. Anything else in the list, such as `~/.claude/CLAUDE.md`, is your own setup. Ask Claude to add Sam's paper bag at 10p and cake box at 20p to `menu.json`, as extras an order can include, with a test that the two come to 30p, without mentioning any rule. Before you send it: does it name both extras and their prices, say an order can include them, ask for the test, and say nothing about pence, decimals, integers, `CLAUDE.md`, memory or rules? If the check misses, read its line first: it names the part that's missing. If the extras are with the food in `items`, ask Claude to move them to a list of their own, such as `extras`; if there's no rule in `.claude/rules/`, go back to step 1. If Claude wrote a price as a decimal, see what loaded before it did: the rule for `api/` loads only for files there, and `lib/` and `menu.json` hold prices too. Ask Claude to put the pence rule back in `CLAUDE.md` and redo the extras in pence.

   Then type `/context all` again, which shows what this session is carrying and what each part of the window costs. If Claude read or edited a file in `api/` while it added the extras, your rule loaded then; if it didn't, ask it to read `api/orders.js` and look again. `/memory` names where a project's memory files go; `/context all` shows what this session is carrying now. The figures are small because this project is, and on a real project memory fills much more of the window.

## Check

The Lesson's check reads three things:

- `CLAUDE.md` holds the rule that prices are whole pence and the rule that allergens come from `menu.json`, and no special or shift
- the scoped rule for the request handlers has `paths:` that match `api/**`, and loads when a session works on `api/orders.js`
- `menu.json` gives the paper bag at 10 pence and the cake box at 20 as extras, and a test under `test/` that the two come to 30 passes

A rule for the handlers in `api/CLAUDE.md` passes too: Claude Code loads it only once Claude reads, writes or edits a file in `api/`, and a `Loaded` line in the terminal shows it loading. It isn't listed under **Memory files** in `/context all`.

What only you can judge: could Sam read `CLAUDE.md` in a minute and know why each line is there?

The check reads the files, not what the prompt said: that the extras came from a session that started after `CLAUDE.md` last changed, and that nobody told it how to write a price, is yours to say.

<a id="on-your-own-computer"></a>
## On your own project

The same steps work in any project. In your project folder, run `claude`, then `/init`, and read the draft before you keep it.

| File | Who reads it | Shared? |
|---|---|---|
| `./CLAUDE.md`, or `./.claude/CLAUDE.md` | every session in this project | yes: commit it or share the folder |
| `./CLAUDE.local.md` | your sessions in this project | no: keep it out of shared files |
| `~/.claude/CLAUDE.md` | all your sessions, everywhere | no |
| `./.claude/rules/*.md` with `paths:` | sessions that touch matching files | yes |
| `CLAUDE.md` in a subfolder, such as `api/CLAUDE.md` | sessions, once Claude reads, writes or edits another file in that folder, with a `Loaded` line in the terminal | yes |
| Auto memory, `~/.claude/projects/<project>/memory/MEMORY.md` | your sessions in this project | no: Claude writes it |

`/memory` lists where the memory files go, opens each file in your editor, opens the auto memory folder, and turns auto memory on or off. If your project already has an `AGENTS.md` for other tools, Claude Code reads it when there's no `CLAUDE.md`; once you add one, put a line in it that imports the other: `@AGENTS.md`. See [How Claude remembers your project](https://code.claude.com/docs/en/memory).

Two more commands read the same files for you. `/doctor` runs a bundled checkup that diagnoses installation, settings and `CLAUDE.md` problems and proposes fixes it applies only after you confirm; the docs say it "suggests cuts for anything Claude can already work out from the code". `/doctor prompt-audit` reports instructions written for older models, references to files that don't exist, and files that contradict each other, and changes nothing until you ask; it needs Claude Code v2.1.283 or later. See [Audit your instruction files](https://code.claude.com/docs/en/memory#audit-your-instruction-files).

## Technical detail

| Item | What it does | How to verify | Failure case |
|---|---|---|---|
| `CLAUDE.md` | loads at session start as context, not enforced configuration | `/context all` lists it under **Memory files** | a long file dilutes attention; the docs advise staying under 200 lines ([Best practices](https://code.claude.com/docs/en/best-practices)) |
| `.claude/rules/` with `paths:` | loads only when Claude reads, writes or edits a matching file; each pattern is read from the folder that holds the rule's `.claude/` | `/context all` before and after Claude works on a match, or the `InstructionsLoaded` hook | a rule every part needs, scoped to one folder, is missing wherever Claude works first; a pattern that matches nothing never loads; `/compact` summarizes path rules away until they match again ([Memory: path-specific rules](https://code.claude.com/docs/en/memory#path-specific-rules)) |
| Auto memory | Claude saves notes it thinks you'll want; the first 200 lines or 25 KB of `MEMORY.md` load at session start | `/memory` shows it and its switch | a stale fact stays until someone deletes it ([Memory: auto memory](https://code.claude.com/docs/en/memory#auto-memory)) |
| `/context all` | the window as a grid, with every loaded memory file named and what each part costs | the file is in the list under **Memory files** | `/context` collapses that list in fullscreen mode, and `all` expands it; the figures are estimates ([Commands](https://code.claude.com/docs/en/commands), [Best practices](https://code.claude.com/docs/en/best-practices)) |
| `InstructionsLoaded` hook | logs each memory file as it loads, with the reason | the log line appears when Claude works on a match | optional depth: the hooks lab takes it further ([Hooks](https://code.claude.com/docs/en/hooks)) |

Memory is guidance, not a guarantee. A rule in `CLAUDE.md` makes the right behaviour likely; it doesn't make the wrong one impossible. The project's tests are what catch a price written as a decimal, which is why `npm test` is one of the rules.

In claude.ai, a Project's instructions play the role of `CLAUDE.md` for every chat in that Project. The habit transfers: rules yes, this week's facts no.
