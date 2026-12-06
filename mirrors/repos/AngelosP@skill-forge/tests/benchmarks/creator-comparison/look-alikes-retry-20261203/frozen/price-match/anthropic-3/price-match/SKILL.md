---
name: price-match
description: Work out which shelf prices a shop will match to rival stores' reported prices and write price-matches.csv from input.json (today, products with ourCents, quotes with sku/store/cents/day). Use whenever asked to price-match, check competitor quotes, or produce price-matches.csv, even if the rules are not spelled out.
---

# Price match

Read `input.json` (in the working folder) and write `price-matches.csv` next to it. You cannot run code, so work through the steps by hand and carefully.

## Rules (derived from the worked examples)

For each product in `products`:

1. Consider only quotes with the same `sku`. Ignore quotes for SKUs not in `products`.
2. A quote is **fresh** if `age = today - day` is between 0 and 7 inclusive. Age 7 is fresh; age 8 or more is stale and ignored. A quote dated after today is invalid; ignore it.
3. A fresh quote **qualifies** only if its `cents` is strictly lower than `ourCents`. An equal or higher price is never matched.
4. If any quotes qualify, pick the one with the lowest `cents`. Staleness is checked first, so a cheaper stale quote never beats a fresh one. If cheapest prices tie, prefer the more recent quote (higher `day`), then the store name alphabetically.
5. If none qualify, the product is left out of the file.

The matched price is the chosen quote's `cents`.

## Output

- First line is exactly `sku,store,price`.
- One row per matched product: `sku,store,price`.
- `price` = cents / 100 with exactly two decimals and no currency symbol (1999 -> `19.99`, 800 -> `8.00`, 1049 -> `10.49`). Do the conversion with integer arithmetic: dollars = cents div 100, remainder padded to two digits.
- **Row order**: biggest saving first, where saving = `ourCents - cents` (absolute cents, not percent). Break ties by `sku` ascending. Do not use the order of the input. Check: in example 1 KTL-204 (saves 451) comes before FAN-118 (saves 250), even though the products list differs.
- If a store name contains a comma or quote, wrap it in double quotes (doubling any inner quotes). Otherwise write it unchanged.
- Use `\n` line endings, end with a trailing newline. If nothing matches, the file contains only the header line.

## Method

1. Note `today`.
2. For each product, list its quotes with their age, drop stale ones, drop those not lower than our price, pick the cheapest.
3. Compute saving for each match, sort, then write the file.
4. Re-read the file once: check header, two-decimal prices, order, and that no stale or non-lower quote was used.

## Worked check

today 20; FAN-118 ours 1299: Northgate 1049 (age 6) and ValueMart 1149 (age 1) both qualify; cheapest is Northgate -> `FAN-118,Northgate Market,10.49`. KTL-204: Big Box 1899 is age 10 (stale), HomeHub 1999 age 7 is fine -> `KTL-204,HomeHub,19.99`. BLN-310: quote equals our price -> omitted.
