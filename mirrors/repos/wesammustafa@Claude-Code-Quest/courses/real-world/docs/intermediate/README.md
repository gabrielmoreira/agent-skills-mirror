# Intermediate: a back office another developer can extend

<sub>**Intermediate** · about 3 hours · Verified against Claude Code v2.1.311 (stable) documentation on 2026-11-24, not yet re-run in a real session</sub>

The website is live, its menu now read from `menu.json`, and the bakery has a back office: Theo takes phone orders into pickup slots on the counter's tablet, and prints allergen labels. In this level you build the kit that lets Sam, the second developer, extend it without you: project memory, an `add-menu-item` skill, access settings, a read-only reviewer, and the decision whether the till's connection earns its place. Then Sam uses the kit in a fresh session to add gift boxes. It runs in Questerm's practice workspace. You need no programming experience: you read short test output and short diffs.

## You're ready for this level if you can

- [ ] Brief Claude with the sources ranked, the reader and what a finished result looks like.
- [ ] Check each claim in a draft against the line it came from, and correct the draft.
- [ ] Leave a fact nobody has confirmed visibly open, as the website does for the ramp.

## Lessons

1. [Decide what Claude should remember](01-decide-what-to-remember.md): Sam re-explains in every session that prices are whole pence. Keep the rules in project memory, cut the facts that go stale by Monday, and add a scoped rule for `api/`.
2. [Turn a repeated job into a skill](02-turn-a-repeated-job-into-a-skill.md): every seasonal item touches the data, the label, the allergens and a test. Write an `add-menu-item` skill for the chestnut loaf, and probe it both ways.
3. [Decide what each part may touch](03-decide-what-each-part-may-touch.md): the till's access key is in `.env`. Deny reads of it, allow `npm test`, ask before `npm install`, turn on the sandbox, and probe each rule.
4. [Bring in a second reviewer](04-bring-in-a-second-reviewer.md): before Saturday, a read-only reviewer on its own model checks the phone-order form, and you act on the finding a test proves.
5. [Connect an outside tool when it earns its place](05-connect-an-outside-tool.md): Theo took orders for pumpkin loaves after they ran out. Decide whether the till's server earns its place over yesterday's export, and allow only its read tools.

## Capstone

[Hand the back office to Sam](capstone.md): in a fresh session Sam adds a pastry gift box with your kit, from a note that calls it nut-free and gives Nadia's mobile, and you fix the kit, not just the box.

## Optional labs

[Model and effort, one variable at a time](lab-model-and-effort.md): the experiment behind lesson 4, on the bakery's repository. Find out why Claude's answer about the slot list's crash was weak before reaching for a bigger model, then give the routine changelog skill cheaper settings, and commit one change with an entry that says what it does. No core lesson or capstone depends on it.

[Hooks that fail closed](lab-hooks-fail-closed.md): the deep end of lesson 3, on the bakery's repository. Register a guard that blocks edits to `package-lock.json` and `.env` even when its own script is missing, find the hole a shell write leaves and close it with a deny rule, and have Claude write a Stop hook that sends it back while the tests fail. No core lesson or capstone depends on it.

[Evaluate, trial and share a plugin](lab-evaluate-and-share-a-plugin.md): the engineering side of lesson 5, on the bakery's repository. Read what a plugin installs before you install it, trial the code intelligence plugin for this repository only and use it to find every caller of `priceOf` before Sam gives it a quantity, then share only the plugin the team chose. No core lesson or capstone depends on it.
