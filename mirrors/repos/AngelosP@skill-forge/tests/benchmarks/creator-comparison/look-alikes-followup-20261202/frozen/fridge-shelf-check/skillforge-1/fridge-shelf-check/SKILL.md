---
name: fridge-shelf-check
description: "Use this skill for the daily community fridge check: deciding which donated items must be taken out and which can stay, from today's day number and a list of items with added day and use-by day (or no date for loose fruit and veg). Produces fridge-check.json with remove and keep lists. Not for general food-safety advice or recipes."
---

# Fridge shelf check

Decide which fridge items come out today and write `fridge-check.json`. Work by reading and writing files only; no scripts are needed.

## Input

Read `input.json` in the working folder:

```json
{"today": 12, "items": [{"item": "Milk", "donor": "Joan", "addedDay": 9, "useBy": 11}]}
```

- `today`, `addedDay`, `useBy` are whole day numbers. `useBy` is `null` for undated loose produce.
- Item names are unique. No item has `addedDay` > `useBy`.
- `donor` is not used in the decision.

## Rules

For each item:

1. Dated item (`useBy` is a number): REMOVE if `useBy < today`. KEEP if `useBy >= today` (the use-by day itself is still fine).
2. Undated item (`useBy` is `null`): compute `age = today - addedDay`. REMOVE if `age >= 3`. KEEP if `age <= 2`. (Added today = age 0 = keep.)
3. Ignore the use-by of an undated item and never apply the age rule to a dated item (a dated item added long ago but still in date stays, e.g. cheese added day 5, use-by 20, today 12).

If `addedDay > today` (not expected), age is negative: treat as keep for undated items. If `today`, `addedDay` or a number field is missing or not a number, do not guess silently: keep the item, and mention it in your reply.

## Ordering (exact)

- `keep`: same order as in `input.json`.
- `remove`: sort by `addedDay` ascending (earliest added first). Break ties by item name, alphabetically, case-insensitive (A before Z). Do not use input order for `remove`.

## Output

Write `fridge-check.json` in the same folder as `input.json`, with exactly two keys, `remove` then `keep`, each an array of item-name strings (not objects), pretty-printed with 2-space indent:

```json
{
  "remove": [
    "Lettuce",
    "Milk"
  ],
  "keep": [
    "Yoghurt",
    "Bananas",
    "Cheese"
  ]
}
```

Every input item appears in exactly one list. An empty list is written as `[]`. Check the counts: `remove` + `keep` = number of input items. Names must match the input exactly.

## Steps

1. Read `input.json`; note `today`.
2. Classify each item per Rules, writing down its verdict.
3. Build `keep` in input order; build `remove` and sort per Ordering.
4. Write `fridge-check.json`, then re-read it to verify.

## Worked example

today = 7. Rice salad (added 1, use-by 9) keep. Plums (added 5, none) age 2 keep. Kale (added 4, none) age 3 remove. Juice (added 6, use-by 7) keep. Eggs (added 4, use-by 6) remove.
Remove sorted: Eggs and Kale both added 4, tie, so alphabetical: Eggs, Kale.
Result: `remove: ["Eggs","Kale"]`, `keep: ["Rice salad","Plums","Juice"]`.
