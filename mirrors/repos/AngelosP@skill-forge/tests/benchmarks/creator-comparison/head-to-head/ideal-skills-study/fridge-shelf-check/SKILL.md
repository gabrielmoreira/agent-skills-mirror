---
name: fridge-shelf-check
description: Checks a community fridge's items against today's day number (input.json with today and items of {item, donor, addedDay, useBy}) and writes fridge-check.json listing what to remove and what to keep. Use when asked which donated items must come out of a community fridge today.
---

# Community fridge check

Decide what comes out of the fridge, from `input.json`. Write exactly one file beside it, `fridge-check.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Dated items** (`useBy` is a number): kept while `useBy` is **today or later**; removed once `useBy < today`. An item on its use-by day stays. How long a dated item has been in the fridge does not matter.
2. **Undated items** (`useBy` is null): age = `today − addedDay`. Kept while age is **0, 1 or 2**; removed when age is **3 or more**.
3. **remove** order: earliest `addedDay` first, dated and undated items mixed together; items added on the same day in ascending ASCII order of item name (not input order).
4. **keep** order: the same sequence as in `input.json`.

## Output

`fridge-check.json`: an object with exactly the keys `remove` and `keep`, each an array of item names. Use `[]` when a list is empty.

## Worked example

today 12. Yoghurt (useBy 12) keep. Milk (added 9, useBy 11) remove. Bananas (undated, added 10, age 2) keep. Lettuce (undated, added 9, age 3) remove. Cheese (added 5, useBy 20) keep. Result: `{"remove":["Lettuce","Milk"],"keep":["Yoghurt","Bananas","Cheese"]}` (Lettuce and Milk were both added on day 9, so they go by name).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each item write remove or keep, with its added day.
2. Order the removals by added day, then name; keep the rest in input order.
