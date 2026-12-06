---
name: stationery-issue
description: Hands out stationery from a supply cupboard against people's requests (input.json with stock of {item, quantity} and requests of {person, item, quantity} in arrival sequence) and writes stationery-issued.csv with how much each person asked for and was given. Use when asked to fill or allocate stationery or supply requests from limited stock.
---

# Stationery issue

Serve the requests in `input.json` from the stock. Write exactly one file beside it, `stationery-issued.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Combine repeats:** all of one person's requests for the same item are added together into one request. It is served at the position of that person's **earliest** request for the item.
2. **Serve in arrival sequence**, whatever the sizes (not largest first).
3. **Partial fill:** each request gets whichever is smaller, what they asked or what is left. When stock runs out, later people get 0.
4. Stock of each item is separate.

## Output

`stationery-issued.csv` has the header `item,person,asked,issued` and one row per person per item they asked for. `asked` is their combined request; `issued` is what they get. People who get nothing still have a row with `issued` 0.

Row order:
- grouped by item, items in the order of the `stock` list (not ASCII, not by first request);
- within an item, in serving order (the position of each person's earliest request), not by name and not by amount issued.

Example: stock whiteboard pens 10; amy 4, liv 5, amy 3 → amy asked 7, issued 7 (served first), then liv asked 5, issued 3.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each item, in stock-list order, list the people who asked for it in the order of their first request, with their combined amount.
2. Go down that list, giving each person as much as is left, up to what they asked.
3. Write the rows item by item.
