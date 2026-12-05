# Beginner: launch a website you can defend

<sub>**Beginner** · about 2 hours 15 minutes · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

Six lessons, the capstone last, built around Juniper Street Bakery at 14 Juniper Street. Nadia, the owner and head baker, wants the website her nephew built last year to be true before the shop's web address goes on its window. You check and correct its four pages in `website/` against what she sent in `brief/`, and read each page in the Preview tab as a customer does. They run in Questerm's practice workspace. You need no terminal, Git or programming experience.

## You're ready for this level if you can

- [ ] Read a short note and say what it promises.
- [ ] Type a sentence and press Enter.

## Lessons

1. [Start Claude Code and check what it tells you](01-start-and-check.md): Nadia changed the hours in September. Check the home page against her hours sheet, line by line.
2. [Give Claude a clear job](02-give-claude-a-clear-job.md): people phone to ask prices. Brief Claude for a menu page with the sources ranked, and approve only the plan you would ship.
3. [Check every claim before anyone relies on it](03-check-every-claim.md): Claude says the menu is done, and a customer with a nut allergy asks about the morning bun. Check each claim against the recipe sheet and in the Preview.
4. [Steer, undo and start fresh](04-steer-undo-and-start-fresh.md): put the Christmas closure on every page, steer Claude when it starts restyling the site, and rewind when an edit changes the prices.
5. [Hand it over: show it is ready](05-hand-it-over.md): write what ready means in `LAUNCH.md`, have a fresh session check the site against it, and save the version that launches.

## Capstone

[Launch the bakery's website](capstone.md): from Nadia's launch brief, an old flyer, an outdated online listing and Theo's notes that disagree, publish the hours, the menu with its allergens, how to get in past the step at the door and how to pre-order, with only the shop's number, and show Nadia in `LAUNCH.md` why every fact can be trusted.

## Optional labs

[From request to commit in code](lab-request-to-commit.md): the code version of lesson 3, Check every claim before anyone relies on it, on the bakery's website and its link checker. Check that Ade's patch to the link checker does only what it says, fix it with a test that fails on his version, read the diff and commit; then fix a missing-page test that passes silently. No core lesson or capstone depends on it.
