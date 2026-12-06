---
name: stationery-issue
description: Work out how much stationery each person receives from the weekly supply cupboard and write stationery-issued.csv. Use whenever a folder has an input.json with a "stock" array of {item, quantity} and a "requests" array of {person, item, quantity}, or the user mentions the office manager's stationery handout, supply cupboard, or issuing stock to requesters, even if they don't name the file.
---

# Stationery issue

Read `input.json` from the working folder and write `stationery-issued.csv` in the same folder. You cannot run code, so do the arithmetic by hand, carefully, as described below.

## Rules (derived from the worked examples)

1. **Combine each person's requests per item.** If one person asks for the same item several times, add those quantities into a single `asked` figure. They get one row per (item, person).
2. **Allocate per item, in order of each person's first request for that item** (the position of their earliest request for that item in `requests`). A later extra request from an earlier person is folded into that person's total; it does not queue behind people who asked in between.
   - For each person in that order: `issued = min(asked, remaining stock)`, then subtract `issued` from remaining stock.
   - People who arrive after stock runs out get `issued` 0, and still get a row.
3. **Row order:** items in the order they appear in `stock`; within an item, people in order of first request (the same order as rule 2).
4. **Omit items nobody requested** (no rows for them).

Why rule 2 matters: with 10 pens, amy asks 4, liv 5, then amy 3 more. Amy's total is 7 and she is served first, so amy gets 7 and liv gets the remaining 3, not 5/5.

## Procedure

1. Read `input.json`.
2. For each item in `stock` order, list the requests for that item in arrival order. Build the list of distinct people by first appearance, summing each person's quantities.
3. Start with the item's stock quantity as `remaining`. Walk the people list, computing `issued` and updating `remaining`.
4. Write the rows. Re-check that for every item the sum of `issued` is at most its stock, and that each `issued` is at most `asked`.

## Output format

- First line exactly: `item,person,asked,issued`
- One line per row: `item,person,asked,issued`, with whole numbers, no spaces after commas, and item/person text copied exactly as in the input (keep case, e.g. `A4 pads`).
- Quote a field in double quotes only if it contains a comma or a quote.
- No blank lines, no extra columns, newline after the last row.

## Example

Stock: glue sticks 3. Requests in order: tom 2, dan 2, bea 1.
Tom gets 2 (1 left), dan asked 2 gets 1 (0 left), bea gets 0:

```csv
item,person,asked,issued
glue sticks,tom,2,2
glue sticks,dan,2,1
glue sticks,bea,1,0
```
