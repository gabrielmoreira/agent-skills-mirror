# Give Claude a clear job

<sub>**Beginner** · Lesson 2 of 6 · about 20 minutes · Needs: [lesson 1](01-start-and-check.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can give Claude a job with its sources, which one wins, who it's for and what it must contain; say who the page is for, and answer Claude if it asks first; choose who approves Claude's edits; and ask for a plan first, and send back a plan you shouldn't approve.

## The job

> **Nadia (owner, Juniper Street Bakery):** People phone to ask prices. Can we have a proper menu page?

People phone the bakery to ask prices. Nadia wants a proper menu page, drafted by Claude from the right file, so nobody reads last year's prices off the website.

The menu page, `website/menu.html`, is still the nephew's placeholder: it says a full menu is coming soon. Nadia's recipe sheet, `brief/recipe-sheet.md`, from 1 September, gives every item and its price. Two older files in `brief/` give prices too: the old flyer, `brief/old-flyer.md`, typed from last year's flyer, and the old website's menu page, `brief/old-menu.html`.

## You need

- Claude Code, installed and signed in as in [lesson 1](01-start-and-check.md). The course's terminal is a real shell on this computer, and Claude's replies, plans and questions are its own: they depend on your words, so yours may differ from the examples here.
- The Preview tab, which shows the lesson's `website` folder as it is on disk.

## The idea

Claude makes what you ask for, from what it reads. Ask vaguely and it fills the gaps from whatever it finds, including last year's flyer.

Sources, audience, outcome and a test for done are the four things Claude can't guess. A good brief names the files to use and which one wins when they disagree, who the result is for, what it must contain, and how you'll know it's done.

## Worked example

1. **A vague request, and what it costs.** Start a session in the lesson's `project` folder:

   ```bash
   claude
   ```

   If Claude Code asks whether you trust this folder, accept it: this is your own practice copy, as in Lesson 1. Send the request exactly as a busy person would type it: `put the pastries and their prices on the menu page`. If Claude asks you something first, answer however you like: the point is what it does with a request this vague. If it asks before it edits `website/menu.html`, choose **Yes**. Then, in the Preview tab, open **Menu** and read the pastries Claude listed. Compare each price with lines 20 to 24 of `brief/recipe-sheet.md`, Nadia's current menu. If one matches last year's flyer instead, such as the croissant at £2.00, Claude took it from there, because nothing said which file wins. If every price matches the sheet, Claude guessed right this time. The request still never said which file wins, so the next run could guess differently.
2. **A clear brief.** First decide: you're about to ask again for the pastries on the menu page. Which addition changes the result most? Asking for it to be really good and friendly doesn't help: adjectives don't tell Claude what to read or what done looks like. Asking Claude to be careful doesn't either: Claude can only check against something. Name what to check against. Now send a brief that names the source and which one wins, what the result is, and how you'll know it's done: `Redo the pastries on website/menu.html from brief/recipe-sheet.md lines 20 to 24. The old flyer and brief/old-menu.html are out of date, so ignore them. List every pastry on the sheet with its price, and nothing about allergens yet.` The brief doesn't say who reads the page, and a customer and Theo, who answers the phone, need different things from it. If Claude asks who it's for, answer: customers, on their phones. If it goes straight ahead, that's fine too. A good clarifying question is one where the answers lead to different pages. When the choice wouldn't change anything, Claude should just go ahead. Reload the Preview tab and read the pastries again: every price now comes from the file you named.
3. **Who approves each edit.** Look at the line under the input. It shows the permission mode: who approves what Claude does. Choose who approves Claude's work before the job starts, not halfway through it.

   | Mode | What happens | Use it when |
   |---|---|---|
   | **Auto**, `⏵⏵ auto mode on` | Background safety checks review each action, and Claude doesn't stop to ask you. A new session starts in it unless your settings choose another mode | Small jobs you'll read afterwards anyway |
   | **Manual**, `⏸ manual mode on` | Claude asks before it edits a file or runs a command | You want to see each change as it happens |
   | **Accept edits**, `⏵⏵ accept edits on` | File edits, and simple file commands such as `mkdir`, `cp` and `rm` inside your folder, go through without asking; other commands still ask | Many small edits you'll review together at the end |
   | **Plan**, `⏸ plan mode on` | Claude reads and proposes a plan, and changes no files until you approve it | A job with several parts, where a wrong approach would waste time |

   Press `Shift+Tab` and watch the line change. Stop when it reads `⏵⏵ accept edits on`: that is the mode for a run of small edits you'll read together at the end. Then press it again until the line reads `⏸ plan mode on`.
4. **A two-file job: ask for a plan first.** Two files have to agree: the pastry list on the menu page and the stylesheet's rules for it. Plan when a job has several parts and a wrong approach would waste your time: you read the plan before any file changes. Send: `Style the pastry list on website/menu.html for a phone: add rules for it to website/style.css, and give the list the class they use. Change nothing else.` Read the plan: does it change only `website/menu.html` and `website/style.css`? If it touches anything else, choose **No, keep planning** and say what to leave alone. Otherwise choose **Yes, manually approve edits**. Careful with keys here: at the approval prompt, `Shift+Tab` approves the plan. To back out, press `Esc` first. Claude now asks before each edit. Read each one and choose **Yes**. When it's done, reload the Preview tab: the pastry list now uses the new rules.

## Your turn

The evidence changes: the rest of the menu, where the old flyer and the old menu page each disagree with the sheet.

1. **Brief Claude yourself.** In your own words, and in plan mode, brief Claude for the rest of the menu: the bread, and the cakes and biscuits. Name the sources and which wins, say who it's for, and say what done looks like. Nadia asked for a proper menu page. Think about what a customer does with it: they open the website on a phone, find the menu and read a price. Approving the plan in step 4 left the session in manual mode. Start your message with `/plan`, or press `Shift+Tab` until the line reads `⏸ plan mode on` before you send it. Either way Claude reads and plans, and changes no file until you approve. For example: `/plan Add the bread and the cakes and biscuits to website/menu.html from brief/recipe-sheet.md, at the sheet's prices: the old flyer and the old menu page are out of date. It's for customers reading it on their phones. Done means every item on the sheet is on the menu at its price, and every page of the site links to the menu.` Read Claude's plan before you answer it: where each price comes from, which files it changes, and anything in it you didn't ask for. The plan is in Claude's terminal, above the menu that answers it: read each numbered step.
2. **Review a plan you shouldn't approve.** Suppose a plan lists every item at the sheet's price, then a last step redesigns the home page to feature the menu, with a new hero and a price list. Don't approve it. Nobody asked for a new home page, and it's the page you checked for Nadia in Lesson 1. A redesign changes a page she has already seen, and you didn't ask for it. You could approve it and undo that part afterwards. That works if you remember. Turning it down now costs one line and changes nothing. A plan is cheapest to fix before it runs. Now check Claude's plan against your brief. If it has a step you didn't ask for, such as any change to `website/index.html`, choose **No, keep planning** and type what to drop, and why. For example: `Drop the home page step and leave website/index.html as it is: Nadia asked for a menu page, not a new home page.` If it misses something your brief asked for, send it back with what's missing. Say what to drop or add and why, so the next plan doesn't bring it back; Claude answers with a revised plan. When the plan has no step for the home page, choose **Yes, manually approve edits**, and at each edit, read what changes before you choose **Yes**. Then reload the Preview tab and read the menu as a customer would, at the phone width: every item, and its price. The Preview tab's toolbar has Reload and the phone width, 390; the menu is under **Menu** in the page's navigation.

   If a plan you approved changed the home page, the check says so. Ask Claude to put it back as it was, or reset the step. If the check says a page has no link to the menu, ask Claude to add one.

## Check

The Lesson's check reads four things:

- every item on `brief/recipe-sheet.md` is on `website/menu.html` at the sheet's price
- no item on `website/menu.html` shows the old flyer's or the old menu page's price
- `index.html`, `visit.html` and `preorder.html` each link `menu.html`, and every link resolves
- `website/index.html` is as it was when the lesson started

What only you can judge: could a customer on a phone find the menu from any page and read every price without scrolling sideways?

<a id="on-your-own-computer"></a>
## On your own project

You did this in the bakery's practice copy. To do the same with your own documents:

1. Put a page you want made and the documents it should come from into a folder, go into it in the terminal, and start `claude`.
2. Write your brief with the four parts: the sources and which wins, who it's for, what it must contain, and how you'll know it's done. Type `@` and a file's path to include that file in your request.
3. For a job with several parts, press `Shift+Tab` until the line under the input says `⏸ plan mode on`, or type `/plan` followed by the task.
4. To make Claude ask you before it starts, end the brief with "Ask me anything you need to know before you start."
5. To read a page as a customer does, open it in your browser, or ask Claude to start the project's preview and give you the address.
6. On native Windows, without WSL, Claude Code may run commands in PowerShell instead of Bash. Briefs and plan mode work the same.

## Technical detail

| Command or setting | What it does | How to check | Watch out for | Reference |
|---|---|---|---|---|
| `Shift+Tab` | moves to the next permission mode | the line under the input names the mode | at a plan approval prompt, `Shift+Tab` approves the plan: press `Esc` first | [Permission modes](https://code.claude.com/docs/en/permission-modes) |
| Accept edits mode | file edits go through without asking, and so do simple file commands such as `mkdir`, `cp` and `rm` inside your folder; anything else still asks | the line reads `⏵⏵ accept edits on` | it holds until you change it, so read the edits together at the end | [Permission modes](https://code.claude.com/docs/en/permission-modes#auto-approve-file-edits-with-acceptedits-mode) |
| `/plan` and a task | enters plan mode and starts the task | the line reads `⏸ plan mode on` | in plan mode Claude can still read files and run commands that only look | [Plan mode](https://code.claude.com/docs/en/permission-modes#analyze-before-you-edit-with-plan-mode) |
| Plan approval | approve with auto mode, approve and confirm each edit, or keep planning; `Ctrl+G` opens the plan to edit it | after approval the mode changes: read the line | approving a plan doesn't review the result: read the pages afterwards | [Permission modes](https://code.claude.com/docs/en/permission-modes) |
| Auto mode | background safety checks review each action; interactive sessions start in it from Claude Code 2.1.283 | the line reads `⏵⏵ auto mode on` | it's a judgment, not a rule, and can be wrong; deny rules still hold in every mode | [Permission modes](https://code.claude.com/docs/en/permission-modes) |
| Questions from Claude | a numbered menu of choices | pick one, or type your own answer | in auto mode Claude keeps going without asking unless your brief invites questions | [Tools reference](https://code.claude.com/docs/en/tools-reference) |

In the VS Code extension and the Desktop app, the mode is a selector labelled with the mode's name, and it applies to that conversation only. In Claude chat outside Claude Code there are no permission modes, because Claude can't edit your files there, but the brief's four parts work the same.
