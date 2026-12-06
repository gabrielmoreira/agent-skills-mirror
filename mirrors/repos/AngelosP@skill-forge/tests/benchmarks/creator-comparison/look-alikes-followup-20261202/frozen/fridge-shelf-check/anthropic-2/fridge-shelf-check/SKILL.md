---
name: fridge-shelf-check
description: Decide which community-fridge items to remove and which to keep from an input.json with today and an items array (item, donor, addedDay, useBy), and write fridge-check.json beside it. Use whenever the user mentions the community fridge, daily fridge check, use-by dates, or loose fruit and veg with no date, even if they don't name this skill. Works by hand, with no scripts.
---

# Fridge shelf check

Read `input.json` in the working folder and write `fridge-check.json` in the same folder, with this shape:

```json
{ "remove": ["name", ...], "keep": ["name", ...] }
```

Every item name appears in exactly one list, spelled exactly as in the input. `donor` is irrelevant.

## Rules (derived from the worked examples)

For each item:

1. **Dated item (`useBy` is a number):** remove if `useBy < today`. If `useBy == today`, keep it, because the use-by day itself is still fine.
2. **Undated item (`useBy` is null):** compute `age = today - addedDay`. Remove if `age >= 3`. Keep if `age <= 2`.
   (Examples: age 2 kept, age 3 removed. Check yourself: today 12, added 9 means age 3, so remove.)

Do the subtraction explicitly for every undated item. Write down the age beside each name before deciding. Mental shortcuts cause off-by-one mistakes at the boundaries (age 2 vs 3, useBy equal to today).

A dated item is judged only by its `useBy`, never by how long it has been in the fridge. For example, cheese added on day 5 with useBy 20 is kept on day 12.

## Ordering (the output must match exactly)

- **keep**: same order as the items appear in the input.
- **remove**: sort by `addedDay` ascending (earliest added first). If `addedDay` is tied, sort by item name alphabetically (A to Z). Dated and undated items are mixed together in this one sort, with no grouping.

Check against Example 1: Milk (added 9) and Lettuce (added 9) tie, so alphabetical gives Lettuce, Milk. Example 2: Soup (24), Bread (25), Pears (26). Example 3: Eggs and Kale both added 4, so Eggs, Kale.

## Procedure

1. Read `input.json`. Note `today`.
2. Make a working table in your reasoning: name, addedDay, useBy, age or comparison, verdict.
3. Build `remove` (sorted as above) and `keep` (input order).
4. Count: `remove` length plus `keep` length must equal the number of items.
5. Write `fridge-check.json` as pretty-printed JSON with 2-space indentation and only the two keys, `remove` first, then `keep`. If a list is empty, write `[]`.
