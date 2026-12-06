---
name: fridge-shelf-check
description: "Use this skill when a community fridge volunteer wants the daily check of which items to take out and which can stay, from a list of donated items with added days and use-by days (including loose fruit and veg with no date), producing a remove/keep list such as fridge-check.json. Not for general food-safety advice or recipes."
---

# Community fridge daily check

## Inputs
Read `input.json` in the working folder:
`{"today": int, "items": [{"item", "donor", "addedDay", "useBy"}]}`.
`useBy` is a day number, or `null` for undated loose produce. Item names are unique.

## Rules (exact)
For each item, compute:
- Dated item (`useBy` is not null): **remove** if `useBy < today`; otherwise keep. An item whose use-by day equals today stays.
- Undated item (`useBy` is null): `age = today - addedDay`. **Remove** if `age >= 3`; otherwise keep. Age 2 or less stays (age 0 = added today stays).
- Ignore `donor`. Do not apply the 3-day rule to dated items, and do not apply `useBy` to undated ones.

These rules were derived from the worked examples (see [examples](references/examples.md)).

## Ordering of output
- `keep`: same relative order as in `input.json`.
- `remove`: sort by `addedDay` ascending (oldest first); ties broken by item name, alphabetical (case-insensitive).

## Steps
1. Read `input.json`; note `today`.
2. Classify every item with the rules above, writing down each item's decision.
3. Build `keep` (input order) and `remove` (sorted as above). Every item appears in exactly one list, using its exact `item` string.
4. Write `fridge-check.json` beside `input.json`, with exactly two keys, `remove` then `keep`, each an array of item-name strings, 2-space indented:
```json
{
  "remove": ["Lettuce", "Milk"],
  "keep": ["Yoghurt", "Bananas", "Cheese"]
}
```
5. Re-check: count of remove + keep equals count of items; no duplicates.

## Edge cases
- Empty `items`: write `{"remove": [], "keep": []}`.
- Nothing to remove or keep: the list is an empty array, never omitted.
- Negative or zero `today`/days: use the same formulas unchanged.
- Missing `useBy` key: treat as `null`. If `today` or `addedDay` is missing or not a number, make the safest choice (remove that item), and mention it in your reply.
- Do not ask questions; do not add extra keys or fields.

## Worked example
today 12: Yoghurt useBy 12 → keep; Milk useBy 11 → remove; Bananas added 10, age 2 → keep; Lettuce added 9, age 3 → remove; Cheese useBy 20 → keep. Remove ties on addedDay 9? Only Lettuce (9) and Milk (9): alphabetical gives Lettuce, Milk. Output as in step 4.
