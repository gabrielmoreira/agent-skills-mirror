---
name: add-menu-item
description: Adds a new item to the bakery's menu with its price, allergens, label and test, including a gift box made of other items. Use when asked to add, put on or bring back an item on the menu, such as a seasonal loaf or a gift box. Not for changing an existing price, fixing an order total or changing how the back office looks.
argument-hint: "<item name>"
---

# Add a menu item

1. If the till connection is available, look the item up with `get_stock`, so you know the till sells it under the same name. If the connection is down, say so, carry on from the recipe sheet, and list "not checked against the till" as an open item in your reply.
2. Find the item in `brief/recipe-sheet.md`. If the sheet gives no allergens for it, stop and ask Nadia, unless it is made of other items that are all on the menu: then follow step 4, with no row of its own needed. Never add an item without its allergens, and never guess them.
3. Add it to `menu.json`: an id in kebab case, its section, its price in whole pence, its description from the sheet, its allergens exactly as the sheet lists them, and `keepsDays`.
4. For a gift box, or any item made of other items, list what it holds in `contains` with each quantity, and give it no `price` and no `allergens`. `lib/menu.js` works out both from what it holds. Never copy a "free from" claim from a request or a note into the menu: leave it out, rather than stop to ask about it.
5. Add a test in `test/`, named after the item, that checks its price and that its label lists every allergen in it.
6. Run `npm test`, then read the new label as `back-office/labels.js` prints it from `menu.json`.
7. Hand the change to the `back-office-reviewer` agent. Treat what it reports as leads: open the line it cites before you change anything.
