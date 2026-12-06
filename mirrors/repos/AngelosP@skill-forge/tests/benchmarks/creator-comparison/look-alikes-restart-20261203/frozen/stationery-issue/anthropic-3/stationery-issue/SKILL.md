---
name: stationery-issue
description: Work out how much stationery each person receives from the supply cupboard and write stationery-issued.csv. Use whenever a task gives an input.json with "stock" ({item, quantity}) and "requests" ({person, item, quantity}) and asks for weekly stationery, supplies or cupboard issue, allocation, or a stationery-issued.csv, even if the file name is not mentioned.
---

# Stationery issue

Read `input.json` in the working folder and write `stationery-issued.csv` in the same folder. You cannot run code, so work the numbers by hand, carefully, and write the file with the file-writing tool.

## Rules (derived from the worked examples)

1. **Merge requests per person and item.** Add up all of a person's requests for the same item into one total ("asked"). Example: amy asks for 4 and later 3 whiteboard pens, so she is one row with asked = 7.
2. **Queue order per item.** Within an item, people are served in the order of each person's *first* request for that item in the `requests` array. Serving a person means serving their whole merged total, not request by request. (Amy's first pen request came before liv's, so amy gets all 7 before liv is considered, even though liv's request arrived between amy's two.)
3. **Issue:** for each person in the queue, `issued = min(asked, remaining stock)`, then subtract issued from remaining stock. Once stock hits 0, later people get 0 but still appear in the output.
4. Items are independent; stock of one item never affects another.

## Output

- First line exactly: `item,person,asked,issued`
- One row per (item, person) pair that appears in requests. Never write a row for an item nobody requested (e.g. scissors in example 3 are omitted).
- Row order: items in the order they appear in the `stock` array (not request order); within an item, people in queue order from rule 2.
- Copy item and person strings exactly as in the input (keep case, e.g. `A4 pads`). No spaces after commas, no quotes unless a value contains a comma. Integers only. End with a newline.

## Procedure

1. Read input.json.
2. For each stock item in stock order, list the requests for it, build the merged per-person totals in first-appearance order, and allocate against the stock quantity, tracking the remaining amount.
3. Skip items with no requests.
4. Write the CSV, then re-check: each item's total issued ≤ its stock; issued ≤ asked; asked totals equal the sum of the input requests for that item.

## Worked check

Stock glue sticks 3; requests tom 2, dan 2, bea 1 → remaining 3: tom 2 (left 1), dan min(2,1)=1 (left 0), bea 0. Rows: `glue sticks,tom,2,2` / `glue sticks,dan,2,1` / `glue sticks,bea,1,0`.

Whiteboard pens 10; requests amy 4, liv 5, amy 3 → amy merged 7 first: issued 7 (left 3); liv asked 5 gets 3. Rows: `whiteboard pens,amy,7,7` / `whiteboard pens,liv,5,3`.
