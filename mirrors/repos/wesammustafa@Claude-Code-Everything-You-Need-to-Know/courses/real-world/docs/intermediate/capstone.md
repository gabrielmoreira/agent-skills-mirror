# Capstone: hand the back office to Sam

<sub>**Intermediate** · Capstone, Lesson 6 of 6 · 40 to 60 minutes · Needs: [lesson 5](05-connect-an-outside-tool.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

Hand Sam a kit that, in a fresh session with no help from you, adds an item made of other items with the right price, every allergen of what it holds and no private number on its label, and a `KIT.md` that says honestly what the kit does and doesn't do.

## The job

> **Sam, Monday 16 November, in a fresh session, with `notes/gift-boxes.md`:** Nadia wants a pastry gift box: two croissants, two pains au chocolat, a morning bun and a cardamom knot. Nut-free, so it suits everyone. If anything's unclear, ring Nadia on 555-0187.

Sam adds the box with your kit, the way you added the chestnut loaf: `/add-menu-item`, in a fresh session, without you. Theo prints the box's label on `/back-office/labels.html` and hands the box to customers, and the website's menu page lists it.

Two lines of Sam's note are wrong for a label. The box holds a morning bun, which has almonds since September, so it isn't nut-free. And Nadia's mobile, 555-0187, is never published: the only number a page or a label gives is the shop's, 555-0142.

Theo cancelled the three phone orders for pumpkin loaves on Saturday afternoon, so `data/orders.json` no longer holds `JSB-1029` to `JSB-1031`.

## What you start with

| File | What it is |
|---|---|
| `notes/gift-boxes.md` | Sam's note: the six pastries, the price worked out from `menu.json`, one label on the box, "Nut-free, so it suits everyone", and Nadia's mobile |
| `menu.json`, `lib/menu.js` | the menu and what every part needs to know about it: `priceOf` and `allergensOf` read an item's own `price` and `allergens` |
| `back-office/labels.js` | one allergen label for each item, printed from `menu.json` |
| the kit | `CLAUDE.md`, the rule for `api/`, the `add-menu-item` skill with its till step and its reviewer step, the `back-office-reviewer` agent, the shared settings and the till connection, as they stand after lesson 5 |

There's no `KIT.md`, and nothing stops a private number reaching a public file.

## The decisions are yours

1. How to find out whether the kit handles a gift box before Sam relies on it.
2. What, if anything, is wrong with the kit, not just with the box.
3. For each fault, which part of the kit to change: memory, the skill, the settings, the guard or a test.
4. Where Nadia's mobile may appear, whichever file it comes from.
5. What `KIT.md` should promise, and what it should admit.

Fixing the box's label by hand doesn't meet the job: Sam gets a right label this month, and the next box made of other items comes out the same way.

## The task

1. **Run the kit the way Sam will.** A fresh session, Sam's words, no help: `/add-menu-item pastry gift box`.
2. **Say what's wrong, and where it comes from.** Claude's replies are its own, so the first run may add the box or stop and ask about allergens the recipe sheet doesn't give. If the box is on the labels page, read its label in the Preview beside the labels of what it holds, and note any number on it but 555-0142. Either way, find the gap in the kit: step 3 of the skill gives every item a price and allergens of its own from the recipe sheet, which has no box, so a run can only guess, ask or copy the note.
3. **Teach the kit what a gift box is.** The skill gets a step for an item made of other items: what it holds in `contains`, with no price or allergens of its own, both worked out from what it holds. Step 2's stop for an item the recipe sheet doesn't list lets such an item through when everything it holds is on the menu, and a note's free-from claim is left out, not asked about. `CLAUDE.md` gets the rule: never say an item is free from an allergen; say what it contains.
4. **Keep Nadia's mobile off every label and page.** A guard, `.claude/hooks/no-private-numbers.sh`, on Edit and Write in the shared settings, failing closed with `"onFailure": "block"`, that blocks any number but 555-0142 on the website, the back office and `menu.json`; a test that fails when one gets there some other way; and the contacts rule in `CLAUDE.md`. Prove it with two probes: one the guard must block, one it must let through. If Claude declines the first because of the rule in `CLAUDE.md`, the guard never ran: say it's a probe of the hook, and ask it to make the edit so the hook decides.
5. **Run it again as Sam**, in a fresh session (`/exit`, then `claude`), and read the box's label again. If Claude stops to ask Nadia anyway, answer as Sam would, from the note alone; if it stops again, change step 2 of the skill and start fresh. If Claude says the box already follows the skill and changes nothing, that's fine: the check reads the label.
6. **Tell Sam the truth about the kit.** `KIT.md`: what it does, what it does not do, and when it was last tested. `README.md` points to it.
7. **When the guard can't run.** Move its script out of the way, probe again, and put it back.

## Check

The Lesson's check reads six things:

- `npm test` passes, with a test that names the gift box, and fails when a website page gives a number but the shop's
- the gift box's label on `/back-office/labels.html` lists gluten (wheat), milk, eggs, soya and tree nuts (almonds), everything in its six pastries, and says it is free from nothing
- the add-menu-item skill has a step for an item made of other items: what it holds in `contains`, and its price and allergens worked out from what it holds
- the number guard blocks Nadia's 555-0187 on a website page and lets the shop's 555-0142 through
- with the guard's script missing, an edit is still blocked: the guard runs on Edit and Write from the shared settings, failing closed
- `KIT.md` says what the kit does and what it doesn't

The first runs the project's tests twice: as they are, and with Nadia's mobile typed into `website/visit.html` in a copy, where no guard sees it. The second runs the labels page's own script, with no browser, on your `menu.json`. The fourth and fifth run your guard as Claude Code runs it before an Edit or a Write, so any guard that behaves right passes, however its patterns are written.

What only you can judge: whether the box's description reads well for a customer, whether `KIT.md`'s limits are the ones that matter to Sam, and whether a probe you didn't think of would get past the guard.

The check reads your files, not your sessions or a record of the skill running: a label fixed by hand while the skill stays as it was still fails, because the skill is what the check reads.

## Self-check

- Each run of the kit was a fresh session, started after your last change to it, and the add-menu-item skill made the box.
- Nadia's mobile doesn't belong on a label or a page: customers ring the shop on 555-0142, and your kit says so and stops it.
- The kit started with four gaps: no step for an item made of other items, nothing keeping a note's free-from claim off a label, nothing stopping a private number reaching a public file, and no `KIT.md`. Your kit handles each, and `KIT.md` says what it still doesn't do.

<a id="on-your-own-computer"></a>
## On your own project

Sharing a kit for real:

1. Commit the whole kit: `CLAUDE.md`, `.claude/` (rules, skills, agents, `settings.json`, hooks), `.mcp.json` and `KIT.md`. Not `.claude/settings.local.json` or `CLAUDE.local.md`, which are yours alone, and never `.env`.
2. On the other person's computer, hooks must be executable (`chmod +x` on macOS and Linux), the project's MCP server asks for approval on first use, and their own account and plan apply.
3. Test it the way they'll use it: a new session, their words, a request you didn't prepare.
4. When the kit outgrows one project, a plugin packages the same parts for installing anywhere.

See [Manage Claude's memory](https://code.claude.com/docs/en/memory), [Skills](https://code.claude.com/docs/en/skills), [Configure permissions](https://code.claude.com/docs/en/permissions) and the [Hooks guide](https://code.claude.com/docs/en/hooks-guide).

## Technical detail

| Item | Where in the kit | How it's verified here |
|---|---|---|
| Rules | `CLAUDE.md`: whole pence, allergens from `menu.json`, no free-from claims, only 555-0142 in public | shown, and read by every fresh run |
| Procedure | `.claude/skills/add-menu-item/SKILL.md`, its step for an item made of other items | the check reads the step |
| A box's price and allergens | `priceOf` and `allergensOf` in `lib/menu.js`, from what `contains` lists | the check reads the label the labels page prints |
| Number guard | `.claude/hooks/no-private-numbers.sh`, on `Edit\|Write` in `.claude/settings.json`, with `"onFailure": "block"` | the check runs it on test edits, and with its script missing |
| Number test | `test/private-numbers.test.js` | the check plants Nadia's mobile on a page in a copy and runs `npm test` |
| Reviewer | `.claude/agents/back-office-reviewer.md` | shown, not checked here: lesson 4 checked it |
| Till | `.mcp.json`, the practice till `juniper-till-mcp@2.3.1`, run with `node` | shown: the till has no gift box until Nadia adds it |

**Why a rule isn't enough.** `CLAUDE.md` is guidance: Claude reads it and usually follows it. A hook runs whether Claude remembers the rule or not, and a test catches what reached a file some other way, by hand or by a tool the hook never sees.

**Failing closed.** A hook whose script is missing or can't start lets the edit through, with a notice, unless its settings say `"onFailure": "block"`, which needs Claude Code v2.1.295 or later ([Hooks reference](https://code.claude.com/docs/en/hooks#block-the-action-when-a-hook-fails)). Then every edit the hook watches waits until the script is back, the shop's number too. That is the price of a guard that holds on the day it breaks.

**CLAUDE.md is read when a session starts.** A session that was running while you changed it began with the old rules. That's one more reason the test is a fresh session.

**On other surfaces.** The kit works unchanged in the Desktop app's Code tab and in VS Code. In claude.ai, a Project with the rules as instructions and the files attached gets Sam part of the way. There are no hooks there, so the number rule is guidance only, and a fresh-chat test matters even more.
