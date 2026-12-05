---
name: add-menu-item
description: Adds a new item to the bakery's menu, such as a seasonal loaf, with its price, allergens, label and test. Use when asked to add an item to the menu or put one on it. Not for changing an existing price, fixing an order total or changing how the back office looks.
argument-hint: "<item name>"
---

# Add a menu item

1. Find the item in `brief/recipe-sheet.md`. If the sheet gives no allergens for it, stop and ask Nadia. Never add an item without its allergens.
2. Add it to `menu.json`, after the last item in its section, with every field: an id in kebab case, its name, its section, its price in whole pence, a description from what's in it, its allergens exactly as the recipe sheet lists them, in lower case, and `keepsDays`. Never work an allergen out from what's in it.
3. Add a test in `test/`, named after the item, that checks its price and that its label lists every allergen in it.
4. Run `npm test`, then read the new label as `back-office/labels.js` prints it from `menu.json`.
5. Hand the diff to the `back-office-reviewer` agent: run `git diff` and give it what that prints, since the reviewer can't run commands. Treat what it reports as leads: open the line it cites before you change anything.
