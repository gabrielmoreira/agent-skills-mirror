---
name: fridge-shelf-check
description: Decide which items a community fridge volunteer must remove today and which stay, reading input.json (today, items with addedDay and useBy) and writing fridge-check.json with "remove" and "keep" lists. Use whenever the task involves a community fridge check, use-by dates, undated loose fruit and veg, or producing fridge-check.json, even if the rules aren't spelled out.
---

# Fridge shelf check

Read `input.json` in the working folder, classify each item, and write `fridge-check.json` beside it. You can't run code, so work through the steps by hand and write the file directly.

## Rules for each item

Let `today` be the number in the input.

1. **Item has a useBy (not null):** remove it if `useBy < today`. If `useBy >= today` keep it. An item whose use-by day is today is still fine.
2. **Item has useBy null (loose fruit/veg):** compute `age = today - addedDay`. Remove it if `age >= 3`. Keep it if age is 0, 1 or 2.
   Ignore addedDay for dated items: a dated item that went in long ago is kept if its use-by hasn't passed.
3. Donor is irrelevant.

Write down each item's verdict before building the output. Re-check boundaries (useBy equal to today, age exactly 2 or 3), since that's where mistakes happen.

## Ordering (matters for exact match)

- **keep:** same order the items appear in input.json.
- **remove:** sort by `addedDay` ascending (earliest added first). If two removed items share an addedDay, put them in alphabetical order by item name. Do not use input order for remove.

Check against the examples: input order Yoghurt, Milk, Bananas, Lettuce, Cheese (today 12) gives remove [Lettuce, Milk] (both addedDay 9, so alphabetical). Soup(24), Bread(25), Pears(26) gives remove [Soup, Bread, Pears].

## Output

Write valid JSON with exactly two keys, `remove` then `keep`, each an array of item name strings (exact names from the input). Every item appears in exactly one list; no other keys. Use an empty array `[]` if a list has nothing. Example:

```json
{
  "remove": ["Lettuce", "Milk"],
  "keep": ["Yoghurt", "Bananas", "Cheese"]
}
```

Finally, count: remove + keep must equal the number of items in input.json.
