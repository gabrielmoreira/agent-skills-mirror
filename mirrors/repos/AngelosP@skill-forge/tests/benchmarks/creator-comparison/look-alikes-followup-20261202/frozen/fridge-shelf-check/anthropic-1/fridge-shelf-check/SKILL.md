---
name: fridge-shelf-check
description: Decide which items a community fridge must remove and which stay, from input.json (today + items with addedDay/useBy), and write fridge-check.json. Use whenever asked to do the daily fridge check, community fridge expiry sweep, or produce fridge-check.json.
---

# Fridge shelf check

Read `input.json` in the working folder (`today`, `items[]` with `item`, `donor`, `addedDay`, `useBy` or null). Write `fridge-check.json` beside it. No code execution is needed; work by hand, carefully.

## Rules for each item

1. **Dated item (`useBy` is a number):** remove if `useBy < today`. If `useBy == today` it is still good on its use-by day, so keep.
2. **Undated item (`useBy` is null, loose fruit/veg):** age = `today - addedDay`. Remove if age >= 3. Age 0, 1 or 2 stays.
3. Ignore `donor`.

(Derived from the worked examples: Yoghurt useBy=today kept; Lettuce age 3 and Kale age 3 and Pears age 4 removed; Bananas, Apples, Plums age 2 kept.)

## Ordering (matters for exact match)

- `keep`: same order as in the input `items` array.
- `remove`: sort by `addedDay` ascending (earliest added first); break ties alphabetically by item name. Do NOT use input order for this list.
  - e.g. Lettuce and Milk both added day 9 -> "Lettuce", "Milk". Soup(24), Bread(25), Pears(26) -> in that order.

## Output

Write exactly this shape, item names only (strings, copied exactly), every item in exactly one list, 2-space indented JSON:

```json
{
  "remove": ["..."],
  "keep": ["..."]
}
```

Use empty arrays if a list has none.

## Procedure

1. Read input.json and note `today`.
2. For each item, classify with the rules above, writing down your reasoning (compare numbers explicitly).
3. Order the lists as specified.
4. Check that remove + keep counts equal the number of items, then write the file.
