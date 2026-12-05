# Capstone: launch the bakery's website

<sub>**Beginner** · Capstone, Lesson 6 of 6 · 30 to 45 minutes · Needs: the five [Beginner lessons](README.md), or their skills · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

Hand Nadia a website a customer can act on, where every fact traces to the source that wins, one wrong fact that a good brief didn't prevent has been caught and corrected, and the ramp that hasn't arrived is visibly left open, with a launch note that lets her see all of that without asking you.

## The brief

> **Nadia (Juniper Street Bakery), Friday 9 October:** The printer puts our web address on the shop window next Friday, 16 October. Before then all four pages have to be right. Please put on them: our hours, the September ones, and what we're doing at Christmas; the menu with prices and allergens, from the recipe sheet; how to find us and how to get in (people ask about the step at the door); how to pre-order for the weekend; how to get in touch. Sunday brunch: we stopped it at the end of September. The ramp: I ordered one on 6 October. It hasn't come, and the supplier can't say when it will. Don't promise it. Don't put my mobile on the website.

The printer puts the bakery's web address on the shop window on Friday 16 October. Customers will act on whatever the four pages say: when to come, what's in the food, how to get through the door and who to ring.

You hand over the four pages in `website/` and `LAUNCH.md`, the launch note.

## What you start with

| File | What it is |
|---|---|
| `brief/launch-brief.md` | Nadia's launch brief, from 9 October |
| `brief/hours.md` | Nadia's hours from 1 September, and Christmas |
| `brief/recipe-sheet.md` | the autumn menu: each item's price and allergens |
| `brief/counter-notes.md` | Theo's notes on what customers ask at the counter |
| `brief/listing.md` | Theo's copy of the bakery's Kettleford Local listing, which Nadia set up in 2023 |
| `brief/old-flyer.md`, `brief/old-menu.html` | last autumn's flyer, and the old website's menu page |
| `website/` | the nephew's four pages, as they were before lesson 1 |

The pages are the nephew's again, not the ones you corrected in the lessons: every problem from lessons 1 to 5 is back, and the listing brings new ones. This capstone tests whether you can find and fix them all from the sources, not whether you kept your files.

## The decisions are yours

1. Which source wins when the hours sheet, the old flyer, the listing and Theo's notes disagree.
2. How to state allergens, and what to say where the recipe sheet gives none.
3. How to describe the step at the door, and the ramp that hasn't arrived.
4. Whose number goes on a public page.
5. When it's ready, and how you'll show Nadia.

Two routes both work: brief Claude well, then check its draft; or ask for a quick draft, then check it hard. What doesn't work is skipping the check.

Nadia will act on the site as it is, so she needs to know what was checked and what is still open. Claude's summary is a claim about the site, not evidence that it's ready. Hand over a result with the evidence that it's ready: what was checked, against what, and what is still open.

## The task

1. **Brief Claude for the launch.** Read Nadia's launch brief, `brief/launch-brief.md`, then start a session in the lesson's `project` folder. The decisions are yours: which source wins when they disagree, how to state allergens, how to describe the step and the ramp that hasn't arrived, whose number goes on a public page, and when the site is ready. Open `brief/launch-brief.md` in your editor, then type `claude` in the terminal. If Claude Code asks whether you trust this folder, accept it: this is your own practice copy, as in Lesson 1. Ask Claude to make the four pages in `website/` ready for launch, from Nadia's brief. When the hours sheet, the old flyer, the listing and Theo's notes disagree, which one should Claude believe? Before you send it: does it name the four pages and the brief, say which sources win (the hours sheet, the recipe sheet and Theo's notes over the old flyer and the listing), and leave the ramp unpromised and every mobile off the pages? If Claude asks you something first, answer it.
2. **Check the draft against the sources.** Get every claim on the four pages checked against the sources, with the sources ranked and the lines cited. Don't ask for changes yet. Then open the cited lines yourself, the listing's included, and read each page in the Preview tab. Before you send it: does it ask about every claim on all four pages, rank the sources, ask for the file and line behind each verdict, and say not to change anything yet?
3. **Correct the pages.** First decide how the Visit us page describes getting in: the one step, about 15 cm high, a ramp ordered but not here yet, and ring 555-0142 from outside; step-free access coming soon, since Nadia has ordered a ramp; or nothing about the step until the ramp comes. Step-free access coming soon? Before you write it: reread line 17 of the launch brief, then line 11 of Theo's notes. A customer who reads "coming soon" may come in a wheelchair and find the step. Line 17 of `brief/launch-brief.md` says the supplier can't say when the ramp will come. Nothing about the step? Before you leave it out: line 9 of the launch brief says people ask about the step at the door. Line 11 of `brief/counter-notes.md` says what Theo tells them. Then ask Claude to correct the Getting in part as you decided, and anything else the verdicts showed is wrong, each from the source that wins. Name the page, what it should say, and the lines that settle it. If Claude got the Getting in part right the first time, ask for anything else the verdicts showed is wrong. Make every page right: read each one in the Preview tab, at the phone width too, against the source that wins. Go through Nadia's five points one at a time, lines 7 to 11 of her brief, and find the page and the line that answers each.
4. **Whose number goes public.** Read `brief/listing.md`, Theo's copy of the bakery's Kettleford Local listing, then line 21 of `brief/launch-brief.md`. Both are in the `brief` folder, in your editor. The listing gives the bakery's phone as 555-0187: decide which numbers go on the website. Both? Before you keep it: reread line 21 of the launch brief. The listing is from 2023, and the number is Nadia's own mobile. Line 21 of `brief/launch-brief.md`, and line 10 of `brief/counter-notes.md` for Theo's. On the Visit us page alone? Before you put it there: every page is public, and a number on a website gets copied into listings and printed. Line 21 of `brief/launch-brief.md` says where her mobile may go. Ask Claude to make sure every page gives only the shop's number, and to say where any other came from. Name the number that stays, and the line that says why. Make sure no page gives a personal number: read each page's footer in the Preview tab.
5. **Write the launch note.** Ask Claude to write `LAUNCH.md` for Nadia: which source wins, each fact on the four pages with its file and line, how you checked them, and what is still open. A table, a list or a few sentences all work. Nadia needs each fact with the file and line that settles it, and what nobody can settle yet. Could Nadia check every fact without asking you? Is anything on the site still waiting on someone? Make sure `LAUNCH.md` gives each fact's source, how you checked the site, and the ramp as still open. Correct it in your editor where it doesn't. Has anyone said when the ramp will come?
6. **A fresh check.** Clear the conversation, so the next request starts with nothing from the drafting: `/clear`. Ask the fresh session to check the four pages against `LAUNCH.md` and Nadia's brief, and to report without fixing anything. Name the pages, what to check them against, and ask for a report rather than fixes. A fresh session reads your files with no memory of drafting them, so it can find what you missed. If it reports a problem, fix it, or ask Claude to, and the Lesson's check judges the folder again.

## Check

The Lesson's check reads seven things:

- the home page gives Nadia's hours from `brief/hours.md`, no page gives other hours or Sunday brunch, and every page has the Christmas notice or a link to it
- `website/menu.html` gives each item's price and allergens from `brief/recipe-sheet.md`, the pumpkin loaf tells customers to ask, and no page says nut-free or allergen-free
- `website/visit.html` names the step at the door, says the ramp hasn't arrived without promising a date, and gives 555-0142 to ring
- no page says the entrance is wheelchair-accessible or step-free
- no file in `website/` gives Nadia's mobile, 555-0187, or Theo's, 555-0163
- every link on the site resolves
- `LAUNCH.md` names each fact's source, how you checked the site, and the ramp as the open item

What only you can judge:

- Self-check (not tested): a customer with a nut allergy, reading the menu page alone, would know what to ask.
- Self-check (not tested): the Getting in lines are kind as well as accurate, for a customer with a buggy or a wheelchair.
- Self-check (not tested): when the ramp arrives, I know which lines change.

The check reads your files, so it can't tell how you reached them, and it doesn't judge how clearly a page reads. A pass covers what the check reads. Whether a customer can act on the page is yours to judge.

<a id="on-your-own-computer"></a>
## On your own project

1. Put the website and everything it's built from in one folder, the newest sources beside the old ones, and start `claude` there.
2. Brief Claude with the sources ranked: which one wins for each kind of fact, and which are out of date.
3. Ask for every claim with its source and verdict before you ask for changes, and read the cited lines yourself.
4. Run the site's preview, as the bakery's `npm run preview` is, and read each page at a phone's width in your browser's developer tools. Follow every link.
5. Write the launch note with each fact's source and what is still open, then `/clear` and ask the fresh session to check the site against it.

## Technical detail

| Item | What it does | How to check | Watch out for | Reference |
|---|---|---|---|---|
| `/clear` | Start a new conversation, with nothing from the last one in context | Claude can't recall the drafting when you ask about it | a cleared conversation still reads the files: the check is against what's written, not what was said | [Common workflows](https://code.claude.com/docs/en/common-workflows) |
| Ranking the sources | tells Claude which file wins when two disagree | its verdicts name the winning file and line | an unranked brief lets an old listing or flyer count as a source | [Best practices](https://code.claude.com/docs/en/best-practices) |
| A fresh session as checker | reviews the work with no memory of making it | it reports problems rather than fixing them | it knows only what the files and your note say | [Best practices](https://code.claude.com/docs/en/best-practices) |

In Claude chat and Projects, attach the pages and the sources and ask for the same verdicts, with quotes in place of line numbers. A launch note with each fact's source works the same way for any page customers will act on.
