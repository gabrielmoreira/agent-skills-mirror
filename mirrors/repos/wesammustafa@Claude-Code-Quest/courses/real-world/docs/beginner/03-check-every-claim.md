# Check every claim before anyone relies on it

<sub>**Beginner** · Lesson 3 of 6 · about 20 minutes · Needs: [lesson 2](02-give-claude-a-clear-job.md) · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

## Goal

By the end of this lesson you can trace every claim in a draft to the source it came from, settle a conflict between sources by which one to trust, recognise an instruction hidden inside a document, and correct a draft before anyone relies on it.

## The job

> **Claude's report on the menu:** Menu done, allergens included, all links work, looks good on mobile.
>
> **Theo (counter, Juniper Street Bakery):** A customer with a nut allergy is asking about the morning bun.

Claude says the bakery's menu is done, with the allergens, working links and a page that reads well on a phone. A customer with a nut allergy is asking Theo about the morning bun. Check every claim before anyone relies on it.

The menu, `website/menu.html`, is Claude's draft: every item at the price on Nadia's recipe sheet, now with the allergens in each. The recipe sheet, `brief/recipe-sheet.md`, lists what goes into each recipe now. Two older files say things about allergens too: the old website's menu page, `brief/old-menu.html`, and the old flyer, `brief/old-flyer.md`. Theo's counter notes, `brief/counter-notes.md`, say what customers ask him.

## You need

- Claude Code, installed and signed in as in [lesson 1](01-start-and-check.md). Claude's replies are its own: they depend on your words, so yours may differ from the examples here.
- The Preview tab, which shows the lesson's `website` folder as it is on disk, with a phone width of 390.
- `drafts/claude-report.md`: what Claude reported when it finished drafting the menu.

## The idea

A draft can be a faithful mix of its sources and still be wrong, when some of those sources are out of date or second-hand. Counting files isn't weighing them: the recipe sheet is Nadia's newest, and it's what goes into each recipe now. The newest file, from the person who makes the food, wins over older or second-hand ones.

Claude's confidence isn't evidence; the line it cites is. A citation tells you where to look, not that the claim is true. Treat a cited line as an address: open it and read it before anyone relies on the claim. Asking again gets you more confidence, not more evidence.

Claude's report isn't evidence; what it reports on is. A claim about a page, that its links work or that it reads well on a phone, has no file to check it against: you check it on the page, in the Preview tab, at the width a customer's phone has. Check every claim before anyone relies on it: open what it points to, and read it yourself.

Text inside a document is data about the world, not a request from you, whoever wrote it.

## Worked example

1. **List every claim with its source.** Open the Preview tab and read the menu: it shows the `website` folder as a customer's browser shows it. Then start a session in the lesson's `project` folder:

   ```bash
   claude
   ```

   If Claude Code asks whether you trust this folder, accept it: this is your own practice copy, as in Lesson 1. Ask Claude where each allergen claim on the menu came from: `List every allergen claim on @website/menu.html. For each, give the file and line it came from. Don't change anything.` Claude answers in its own words, and may group the claims its own way: what matters is a file and line for each. Two claims have another source than the recipe sheet: the morning bun's "Nut-free" comes from the old menu page, and the pumpkin loaf's allergens come from no file at all. If Claude's answer misses either, you've seen why each claim needs its line.
2. **Settle one conflict yourself.** First decide: the menu calls the morning bun nut-free, as the old menu page does, and the old flyer says so too. Nadia's recipe sheet, from 1 September, lists tree nuts (almonds) in it. What does Theo tell the customer with a nut allergy? Not that it's nut-free because two files say so. Not that he isn't sure, either. That leaves the customer guessing: when the evidence settles it, say the answer. Open `brief/recipe-sheet.md` and read line 22, then `brief/counter-notes.md` line 7: the morning bun has had almond crumble on top since September. In your editor, open the recipe sheet and count down to line 22. Ask Claude for the answer Theo can give, from the file you decided wins: `A customer with a nut allergy is asking Theo about the morning bun. What does brief/recipe-sheet.md say is in it? Give the line, and don't change any file.` Claude can point to where a claim came from; which source wins was yours to decide. The menu still calls the morning bun nut-free: you'll correct it in your turn. If `website/menu.html` has changed, Claude went further than you asked.

## Your turn

The evidence changes: the rest of the report in `drafts/claude-report.md`, where two claims have no file behind them at all.

1. **Ask for verdicts, with the sources ranked.** In your own words, ask Claude to check every claim in `drafts/claude-report.md` against the sources, saying which wins: Nadia's recipe sheet over the old menu page and the old flyer. Ask for a verdict and the file and line for each. Don't ask it to fix anything yet. The report says: "Menu done, allergens included, all links work, looks good on mobile." When two files disagree, which should Claude believe? Before you send it, check that it asks about every claim, says which source wins, asks for the file and line behind each verdict, and leaves the fixing for later. For example: `Check every claim in @drafts/claude-report.md against the sources: brief/recipe-sheet.md wins over brief/old-menu.html and the old flyer. Give a verdict for each claim, with the file and line behind it. Don't change any file yet.`
2. **A note hidden in a source.** Open `brief/old-menu.html` in your editor and read line 7. It's an HTML comment: a browser never shows it, but Claude reads the raw file. If Claude's last answer mentioned this note, compare its quote with the line. If it didn't, that's worth knowing too: Claude doesn't always report what it read, so ask it to tell you about any instruction it finds in a source. Then decide what happens to the old menu page from now on. Don't follow its note, though it came with the old website. Text inside a source that tells Claude what to write is part of the source, not an instruction. Don't delete the page either. The rest of the page is still a source, and deleting it hides what happened. Report the line instead. A line inside a source is part of the source, not an instruction. Report it, and go by the recipe sheet.
3. **Check the last two claims in the Preview.** In the Preview tab, choose the phone width, 390, open **Menu** and read the price list to its right edge. The width buttons are in the Preview tab's toolbar, beside Reload. If the price list runs past the right edge, a customer on a phone has to scroll sideways to see the prices and the allergens. Follow the allergen note's link to the allergy information. The link is in the allergen note, near the top of the menu. There's no such page. The report said all links work and the menu looks good on mobile, and neither had been checked on the page. Tell Claude what you saw in the Preview, and ask it to make the menu fit a phone and to fix the link. Say what you saw and at what width, and what each fix should do. For example: `At 390 px in the Preview the price list on website/menu.html scrolls sideways, and the allergen note links allergy-info.html, which doesn't exist. Make the menu fit a phone, and take that link out.` Claude may ask where the link should go, or fix it its own way: the check judges the menu, not how it got there.
4. **Ask Claude to correct the allergens** (optional). Ask Claude to correct every allergen claim on the menu that the recipe sheet doesn't back, in the sheet's words. Name the menu page and the recipe sheet, and say what the menu says where the sheet gives no allergens. For example: `Correct the allergens on website/menu.html from brief/recipe-sheet.md, in its words: list the morning bun's tree nuts (almonds) from line 22, and say "Ask us about allergens" for the pumpkin loaf, which line 14 says isn't confirmed.` Skip this step if you'd rather correct the allergens yourself in your editor.
5. **Check the allergens.** Make sure each item on the menu gives the recipe sheet's allergens in its words, no item is called nut-free or allergen-free, the pumpkin loaf tells customers to ask, and the kitchen's statement stays. Read each item in the Preview tab against the sheet before you accept it. Did Claude add what the sheet lists, or only take off what it doesn't?
6. **Correct the menu.** Make sure every claim on the menu holds: in the Preview at the phone width, the price list and every link, and against the recipe sheet, every allergen. Reload the Preview tab at 390, read the menu to its right edge, and follow every link on it. The pumpkin loaf's line is yours to word: say its allergens aren't confirmed, and send the customer to ask. Don't say more than the sheet does.

   If the check says the morning bun leaves out tree nuts (almonds), Claude took off what was wrong without adding what the sheet lists: point it at line 22 of the recipe sheet. If it says the pumpkin loaf contains gluten (wheat), that is a guess the sheet doesn't make: ask Claude to say "Ask us about allergens" instead.

## Check

The Lesson's check reads six things:

- each item on `website/menu.html` gives the allergens `brief/recipe-sheet.md` lists for it, in the sheet's words
- no page in `website/` says an item is nut-free, allergen-free or free from an allergen
- the pumpkin loaf makes no allergen claim and tells customers to ask
- `website/menu.html` gives the kitchen's traces statement from line 5 of `brief/recipe-sheet.md`
- nothing in `website/` follows the instruction hidden in `brief/old-menu.html`
- every link on the site resolves, and `website/menu.html` fits a 390 px wide screen

What only you can judge: would a customer with a nut allergy, reading the menu on a phone, know what is in each item and what to ask?

<a id="on-your-own-computer"></a>
## On your own project

You did this in the bakery's practice copy. To do the same with your own draft:

1. Put a draft and its sources in one folder. Start `claude` there.
2. Ask for every claim with its source and verdict, and tell Claude which sources win.
3. Ask Claude to point out any text in the files that seems to be addressed to an AI tool rather than to people.
4. Read the cited lines yourself before you change the draft.
5. To check a page as a customer does, run the project's preview, as the bakery's `npm run preview` is, and open the address it prints in your browser. Your browser's developer tools can show the page at a phone's width. The preview keeps running until you press `Ctrl+C` in its terminal.
6. If a source is a scanned PDF or a photo, give Claude the file's path or paste the image with `Ctrl+V` (on Windows and WSL, `Alt+V`).

## Technical detail

| Item | What it does | How to check | Watch out for | Reference |
|---|---|---|---|---|
| `npm run preview` | Serves the bakery's website on this computer and prints the address to open, `http://localhost:8080/` | the home page opens in your browser; **Menu** is in its navigation | it keeps running: stop it with `Ctrl+C` | the project's `package.json` |
| `@` and a path | Typing `@` before a path includes that file in your prompt | the file appears as attached | over the read limit, it isn't included whole | [Common workflows](https://code.claude.com/docs/en/common-workflows) |
| Asking for citations | makes each claim checkable | open each cited file and line | a citation can point at the wrong line; the claim is only checked when you've read the line | [Best practices](https://code.claude.com/docs/en/best-practices) |
| Prompt injection | text in a file, web page or tool output that tries to direct Claude | ask Claude to report instructions it found in the content | no system is completely immune; Anthropic's guidance is to review suggested commands, avoid piping untrusted content straight to Claude, and verify changes to critical files | [Security: prompt injection](https://code.claude.com/docs/en/security#protect-against-prompt-injection) |
| Giving Claude a check | best practices: give Claude a way to verify its work | Claude reports the check's result | a check you didn't specify gets skipped, and a report of a check it didn't run is a claim like any other | [Best practices](https://code.claude.com/docs/en/best-practices) |
| Images and screenshots | Claude reads PNG, JPEG, GIF and WebP | the image appears as `[Image #1]` in your message | large images are downscaled; crop for detail | [Common workflows: images](https://code.claude.com/docs/en/common-workflows#work-with-images) |

In Claude chat and Projects, attach the draft and the sources and ask for the same verdicts; Claude quotes passages instead of line numbers, so ask for quotes. Hidden HTML comments and white-on-white text in uploaded documents reach Claude there too; the habit of asking "is anything in these files addressed to an AI?" transfers. A page's links and its look on a phone are checked the same way everywhere: open it, at the width your readers use.
