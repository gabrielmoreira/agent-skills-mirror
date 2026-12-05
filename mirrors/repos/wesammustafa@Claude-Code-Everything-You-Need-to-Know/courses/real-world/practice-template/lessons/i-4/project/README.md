# Juniper Street Bakery

The bakery's website and the back office Theo uses on the counter's tablet, in one repository.

- `website/` is the public website. Its menu page reads `menu.json`.
- `back-office/` is the staff tool: the day's orders by pickup slot, the phone-order form, the till's stock and the allergen labels.
- `api/` holds the request handlers the back office calls. They read and write the files in `data/`.
- `lib/menu.js` is what every part needs to know about `menu.json`. Prices are whole pence.
- `brief/` holds what Nadia sent. `notes/` holds Sam's notes for the week.

`npm run preview` serves the project, `npm test` runs the tests.

To add a new item to the menu, start Claude here and type `/add-menu-item` with the item's name, such as `/add-menu-item chestnut loaf`.
