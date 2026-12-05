# Hand it over: show it is ready

<sub>**Beginner** · Lesson 5 of 6 · about 20 minutes · Needs: [lesson 4](04-steer-undo-and-start-fresh.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can write down what ready means, as criteria with evidence, have a fresh Claude session check the work against them, without the conversation that made it, and hand over something another person can verify.

## The job

> **Nadia (owner, Juniper Street Bakery):** The printer puts our web address on the shop window on Friday. How do I know it's right?

The website is the one you've worked on: four pages in `website/`, with the hours corrected, the full menu with its allergens, and the Christmas notice on every page. What Nadia and Theo sent is beside it in `brief/`: her hours sheet, the recipe sheet, Theo's counter notes, the old flyer and the old website's menu page.

## You need

- Claude Code, installed and signed in as in [lesson 1](01-start-and-check.md). Claude's replies are its own: they depend on your words, so the fresh check's findings may differ from the examples here.
- The Preview tab, which shows the lesson's `website` folder as it is on disk.

## The idea

"It's right, I checked" can't be checked. A launch note with a source for every fact can be checked, by Nadia, by you next month, or by a fresh session in thirty seconds.

A new session, or this one after `/clear`, starts with no memory of this conversation. It knows only what's in the files. If the website can be verified by something that knows only the files, it can be verified by Nadia.

## Worked example

1. **Why a fresh session.** First decide: the website is finished. Who should do the final check before the printer puts its address on the shop window? Not the same session that corrected it. That session remembers why it wrote each line, and it tends to agree with itself. It will check what it meant, not what's on the page. Not nobody, either. Each page was checked in its own lesson. Nobody has checked the four pages together since. A fresh session that sees only the files and your written criteria is right. It knows nothing you didn't write down, which is exactly the position Nadia, or next month's you, will be in.

   Start a session in the lesson's `project` folder:

   ```bash
   claude
   ```

   A new session starts with no memory of any earlier conversation, and so does this one after `/clear`. It knows only what's in the files. It won't know which source you trusted, or why the brunch line is marked, unless a file says so. Anything that's only in the conversation is about to be lost. (Writing such things down where every new session reads them is Intermediate Lesson 1.) If Claude Code asks whether you trust this folder, accept it: this is your own practice copy, as in Lesson 1.
2. **Write down what ready means.** What a customer acts on becomes the criteria: when to come, what it costs, what's in it, and when the shop is shut. Send:

   `Make LAUNCH.md for Nadia. For each fact the website gives customers about the opening hours, the prices, the allergens and the Christmas closure, give the page, what it says, and the file and line in brief/ that supports it. Add a "Still open" section for anything not confirmed. Don't change the website.`

   If Claude asks before it writes the file, read the request and choose **Yes**. Open `LAUNCH.md` in your editor and spot-check two rows against the files: it is at the top of the folder, beside `README.md`. If both rows hold, the note is the website's evidence, in one place Nadia can read. If a row names the wrong file or line, or rests on the old flyer or the old menu, tell Claude which row and ask it to correct that row from the current source.

## Your turn

1. **Run the fresh check yourself.** Start an empty conversation, so the check knows only what's written down: type `/clear`. Then, in your own words, ask the fresh session to check the website against `LAUNCH.md` and the sources in `brief/`, and to report problems rather than fix them. The choice that's yours: what to check. The address on the window leads to the whole website, not only the home page. Checking only the home page is quicker. Decide. Before you send it: did you send it after `/clear`? Does it name `LAUNCH.md` as what to check against, the files in `brief/` as the evidence, and which pages to check? Does it ask for a report of problems, not fixes? Stuck? Ask yourself what the check should measure against, and what counts as evidence. Should the checker also be the fixer? You'll want to see the findings first.
2. **Fix it, or note it?** Say a fresh check reports these three things (yours may word them differently, find fewer, or find others): Theo's mobile in the pre-order page's footer, the brunch line's "Nadia to confirm", and the logo's empty alt text. The printer comes on Friday. What do you act on? Not all three. The brunch line is Nadia's question, not a mistake, and the logo's empty alt text is right: the logo sits beside the shop's name, so a screen reader would only say the name twice. Not none, either. **Still open** is for what the evidence can't settle yet. Theo's mobile is settled: line 10 of his counter notes asks for it to come off the website. Act on what the evidence settles, and leave what only Nadia can answer for Nadia.
3. **Ask Claude to make it ready.** This step is optional. Ask Claude to take Theo's mobile off the pre-order page, and to add the contact details to `LAUNCH.md` with their source. Name both files, and say what changes in each. Before you send it: does it name Theo's mobile and the pre-order page, ask for a contact line in `LAUNCH.md` with its source in `brief/`, and leave the logo's alt text and the brunch line as they are? Or skip the step and make the changes yourself in your editor.
4. **Make it ready.** Make sure no page in `website/` gives Theo's mobile, and that `LAUNCH.md` names a source in `brief/` for each thing a customer relies on: the hours, the prices, the allergens, the Christmas closure and the contact details. Stuck? Which file in `brief/` says which phone number may go on the website? Then read the pre-order page in the Preview tab: whose number is in its footer? The exact lines, if you want them: take "Questions about a pre-order? Text Theo on 555-0163." off the pre-order page, and add to `LAUNCH.md`: Every page: Phone 555-0142, the shop's, is the only number: Theo's mobile stays off the website (`brief/counter-notes.md`, lines 9 and 10).

   Before you call it ready, read everything that changed in one place:

   ```text
   /diff
   ```

   Read the whole change before you hand it over: `/diff` shows every edit in the folder, yours and Claude's together. You see the files that changed, each with its added and removed lines: the pre-order page's removed line among them. `LAUNCH.md` is a new file: if it isn't in the list, read it in your editor. If the diff panel is already open beside the conversation, read it there: typing `/diff` again closes it. Nothing here is a surprise if you read each change as it happened. The point is to be sure, in one place, before the printer comes.

5. **Save a version.** When it's ready, ask Claude to save a version called "Website ready for launch". Ask for a version of the website and its launch note, and give it a name. Claude records a snapshot of the folder you can always go back to, even after rewinds and new sessions. Under the hood this is a Git commit; you don't need to know Git to use it. If Claude says Git doesn't know who you are, let it set a name and email for this folder only, then save the version.

## Check

The Lesson's check reads three things:

- `LAUNCH.md` names a source for the hours, the prices, the allergens, the Christmas closure and the contact details
- no page in `website/` gives Theo's mobile, 555-0163
- the version "Website ready for launch" holds the fix

It reads the files and the saved versions, never your sessions: no check can see whether the fresh check ran in a fresh session, so that part is yours to judge.

What only you can judge: Nadia, who wasn't in any of these conversations, could use `LAUNCH.md` to answer a customer. If someone rings asking "are you open on Christmas Eve?", which row answers them? And **Still open** holds what only Nadia can settle, such as Sunday brunch, or says nothing is, because you looked.

<a id="on-your-own-computer"></a>
## On your own project

You did this in the bakery's practice copy. In any project a fresh session works the same way: it starts with no conversation history.

1. Write the launch note in the same folder as the work.
2. Start a fresh session: `/clear` in the current one, or `/exit` then `claude` again. Project memory files, if you have any, still load; that's Intermediate Lesson 1.
3. Ask it to check the work against the note and report, not fix.
4. To save a version: if the folder is a Git repository, ask Claude to commit with a message; if it isn't, ask Claude to set one up, or copy the folder somewhere safe. On Windows without Git installed, Claude Code can't make Git commits until you install Git for Windows.

## Technical detail

| Item | What it does | How to check | Watch out for | Reference |
|---|---|---|---|---|
| `/clear` | starts an empty conversation in the same session | the conversation is empty; the earlier one is in `/resume` | none | [Commands](https://code.claude.com/docs/en/commands) |
| A fresh session as reviewer | Anthropic's best practices suggest a fresh context for review, because the writer's context biases the check | the reviewer cites files, not "as we discussed" | a reviewer given your conclusions agrees with them: give it criteria and sources only | [Best practices](https://code.claude.com/docs/en/best-practices) |
| What a new session loads | project memory (`CLAUDE.md`), settings and skills' descriptions; not the previous conversation | `/context` or `/memory` | rules said only in chat are gone | [Memory](https://code.claude.com/docs/en/memory) |
| Saving a version (a Git commit) | records the folder's state with a message | `git log --oneline` lists it | committing on Windows needs Git for Windows; checkpoints are not version control | [Common workflows](https://code.claude.com/docs/en/common-workflows), [Checkpointing](https://code.claude.com/docs/en/checkpointing) |
| `/diff` | shows what changed in the folder, yours and Claude's edits together | the files you expected, and nothing else, are listed | it reads the working tree, so a change already committed isn't in it | [Interactive mode](https://code.claude.com/docs/en/interactive-mode#review-changes-with-%2Fdiff) |
| Verification commands | for code changes: `/code-review` reviews the diff in a fresh subagent that never saw your conversation, `/security-review` looks for vulnerabilities in your branch, and `/verify` builds and runs the app to see the change work | see their pages | they review code, not documents, and `/security-review` needs an `origin` remote | [Commands](https://code.claude.com/docs/en/commands), [Review locally](https://code.claude.com/docs/en/code-review-local) |

In Claude chat, a new conversation is the fresh session: attach the work, the sources and the launch note, and ask for a report. In a Claude Project, files you add to the Project's knowledge are available to every new chat in it, which is chat's version of written down where every new session reads it. The Desktop app's Code tab and the VS Code extension start new sessions from their session lists.
