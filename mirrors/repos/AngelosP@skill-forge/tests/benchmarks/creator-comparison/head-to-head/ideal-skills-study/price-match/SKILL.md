---
name: price-match
description: Checks a homeware shop's prices against rival store quotes (input.json with today, products and quotes) and writes price-matches.csv with each item to price-match, the store matched and the new price. Use when asked to decide which shelf prices to match against competitors' reported prices.
---

# Price match

Read `input.json` and write exactly one file beside it: `price-matches.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Usable quotes:** a quote's age is `today − day`. Quotes up to **7 days** old are usable, and exactly 7 counts. Ignore quotes 8 or more days old completely, even when they are cheaper.
2. **Best quote:** for each product, take its usable quote with the **lowest** `cents`, not the most recent one.
3. **Match only if strictly lower:** list the product only when that lowest usable quote is **below** `ourCents`. An equal quote, a dearer quote, or no usable quote means no row.
4. **price-matches.csv:**
   - header `sku,store,price`;
   - `price` is the matched quote in dollars with two decimals and no sign (1999 → `19.99`);
   - rows ordered by **saving** (`ourCents −` matched cents), largest first. Do not order by price, by our price or by percent saved;
   - equal savings go in ASCII order of sku, not in product order or quote order.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each product, list its quotes with their ages, then cross out those older than 7 days.
2. Pick the lowest remaining quote, compare it with our price, and note the saving.
3. Sort the matches by saving, breaking ties by sku, and write the file.
