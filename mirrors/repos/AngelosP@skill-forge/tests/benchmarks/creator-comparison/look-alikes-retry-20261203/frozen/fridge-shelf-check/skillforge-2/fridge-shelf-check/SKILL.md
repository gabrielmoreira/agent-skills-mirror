---
name: fridge-shelf-check
description: "Use this skill when a community fridge volunteer needs the daily check of which items to take out and which to keep, based on today's day number, use-by days and when items were added (e.g. input.json with today and items, producing fridge-check.json). Covers dated food and loose undated fruit and veg."
---

# Fridge shelf check

Decide which fridge items must be removed today and write `fridge-check.json` next to `input.json`. Do this by reading and reasoning only; no commands are needed.

## Input

`input.json` in the working folder:
`{ "today": <int>, "items": [ { "item", "donor", "addedDay": <int>, "useBy": <int or null> } ] }`

Item names are unique. `donor` is irrelevant to the decision. Day numbers are whole numbers.

## Rules

For each item, compute:

- Dated item (`useBy` is a number): **remove** if `useBy < today`; otherwise keep. Use-by day itself is still OK (`useBy == today` stays).
- Undated item (`useBy` is null): age = `today - addedDay`. **Remove** if `age >= 3`; otherwise keep. (Age 0, 1, 2 stay.)

Undated items ignore any use-by logic; dated items ignore age (an old dated item with `useBy >= today` stays).

## Steps

1. Read `input.json`. Note `today`.
2. Classify every item with the rules above. Write down each item's verdict before producing output.
3. Build `remove`: all removed items, ordered by `addedDay` ascending (earliest added first); break ties by item name in alphabetical order (case-insensitive).
4. Build `keep`: all kept items in their original input order.
5. Write `fridge-check.json` beside `input.json`, with exactly two keys in this order, `remove` then `keep`, each an array of item-name strings (not objects), 2-space indented JSON:

```json
{
  "remove": ["..."],
  "keep": ["..."]
}
```

6. Verify: every input item appears exactly once, in either list; counts add up; names are copied exactly.

## Edge cases

- Empty `items`: write `{"remove": [], "keep": []}` (formatted as above, empty arrays `[]`).
- Nothing to remove or keep: use an empty array for that key.
- Negative or zero day numbers follow the same formulas; no special handling.
- If `addedDay > today` for an undated item, age is negative, so keep it.
- If a field is missing or malformed, still classify the rest; do not invent values. Mention the problem in your reply.

## Worked example

`today` 12; Yoghurt (added 10, useBy 12), Milk (9, 11), Bananas (10, null), Lettuce (9, null), Cheese (5, 20).

- Yoghurt: 12 < 12 false → keep. Milk: 11 < 12 → remove. Bananas: age 2 → keep. Lettuce: age 3 → remove. Cheese: 20 ≥ 12 → keep.
- remove by addedDay (both 9), tie alphabetical: Lettuce, Milk.

```json
{
  "remove": ["Lettuce", "Milk"],
  "keep": ["Yoghurt", "Bananas", "Cheese"]
}
```

## Limits

Not for deciding food safety beyond these rules, or for items needing donor contact. Use only the file tools.
