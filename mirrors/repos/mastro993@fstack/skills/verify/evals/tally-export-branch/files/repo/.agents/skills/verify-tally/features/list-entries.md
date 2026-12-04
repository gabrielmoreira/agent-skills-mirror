# List entries

A clerk lists the day's entries and their total, as a table or as JSON.

## Sub-features

- `list-plain` prints one row per entry and a `total` line.
- `list-json` prints entries and a total in euros.

## How to get to it (user POV)

- Run `bin/tally list`.
- Run `bin/tally list --json`.

## Driving it with bin/tally

Preconditions:

- The baseline from the README.

- **Plain.** Run `bin/tally list`. Three rows, last line `total 183.49`.
- **JSON.** Run `bin/tally list --json`. Three entries, and `total` is `"183.49"`, the sum of the entries' `amount` values.

## Gotchas

- The JSON `amount` and `total` are strings with two decimals.
