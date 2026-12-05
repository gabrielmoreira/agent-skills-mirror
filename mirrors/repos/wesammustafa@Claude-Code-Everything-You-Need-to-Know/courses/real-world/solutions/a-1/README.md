# Juniper Street Bakery

The bakery's website, the back office Theo uses on the counter's tablet, and the online ordering that opens for Christmas Eve, in one repository.

- `website/` is the public website. Its menu page reads `menu.json`, and `website/order.html` takes online orders for Christmas Eve.
- `back-office/` is the staff tool: the day's orders by pickup slot, the phone-order form, the till's stock and the allergen labels.
- `api/` holds the request handlers the order page and the back office call. They read and write the files in `data/`.
- `kitchen/` is the kitchen list. `npm run kitchen` writes `kitchen/index.html` for the next pickup day, or `node kitchen/build.js 2026-12-24` for the day you name.
- `jobs/` sends what the shop sends: `node jobs/confirmations.js <day>`, `node jobs/prep-report.js <day>` and `node jobs/allergen-notice.js <item> <change>`. Each writes to `outbox/`.
- `run/run.sh <prompt file>` runs one job with `claude -p` and nobody at the keyboard, inside `run/bounds.json`. `LIMITS.md` says what it may do and when to stop it.
- `lib/menu.js` is what every part needs to know about `menu.json`. Prices are whole pence.
- `brief/` holds what Nadia and the suppliers sent. `notes/` holds Sam's notes.

`npm run preview` serves the project, `npm test` runs the tests, and `.github/workflows/test.yml` runs them on every push to `main` and every pull request.

The kit that lets someone else extend it is described in `KIT.md`.

`GO-NO-GO.md` records what opened on Friday 4 December and what was held.

To print the kitchen list, build it with `npm run kitchen` and print `kitchen/index.html`: the totals come first, then each slot on a page of its own.

`GET /api/gift-boxes` lists the gift boxes, each with its contents, its price in pence and its allergens.
