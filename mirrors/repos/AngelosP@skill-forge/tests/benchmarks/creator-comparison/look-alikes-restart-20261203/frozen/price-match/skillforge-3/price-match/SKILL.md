---
name: price-match
description: "Use this skill when a shop wants to match its shelf prices to rival stores' reported prices: deciding which products to price-match, which competitor to match and what to charge, from staff-reported quotes with dates (e.g. an input.json with today, products and quotes, producing price-matches.csv). Not for general price changes, markups or discounts without competitor quotes."
---

# Price match

Decide which of our products get matched to a rival's price, and write `price-matches.csv`.

## Inputs
`input.json` in the working folder:
- `today`: whole day number.
- `products`: `[{sku, ourCents}]`, our price in integer cents.
- `quotes`: `[{sku, store, cents, day}]`, a rival's price seen on day `day`.

If `input.json` is missing or unparseable, stop and tell the user. Do not invent data.

## Rules
For each product, in this order:

1. **Candidate quotes**: quotes with the same `sku` as the product, and
   - `age = today - day` satisfies `0 <= age <= 7` (a quote 7 days old counts; 8 days old is stale and ignored; a quote dated after today is ignored as invalid), and
   - `cents > 0`.
2. **Must undercut**: keep only candidates with `cents < ourCents` (strictly). A quote equal to or above our price is ignored.
3. **Pick the best**: the lowest `cents` among the remaining. Ties: the most recent `day` (largest), then store name alphabetically (case-sensitive ascending).
4. If no quote remains, the product is not in the output. The match price is the chosen quote's `cents`.

Stale quotes are filtered out before comparing, so a cheaper stale quote never wins over a fresh one.

Other cases: quotes for skus not in `products` are ignored. If a sku appears twice in `products`, use the first. Products with no quotes are skipped. If nothing qualifies, write only the header line.

## Output order
Sort matched rows by `saving = ourCents - cents` descending (largest cash saving first); ties by `sku` ascending (plain character order). Do not use input order.

## Output file
Write `price-matches.csv` beside `input.json`:
- Header exactly `sku,store,price`, then one row per match, LF line endings, trailing newline.
- `price` = `cents / 100` as dollars with exactly two decimals, no currency symbol, no thousands separator: `whole = floor(cents/100)`, `frac = cents mod 100` padded to 2 digits (1049 -> `10.49`, 800 -> `8.00`, 5 -> `0.05`).
- If a store name contains a comma, double quote or newline, wrap it in double quotes and double any inner quotes. Otherwise leave unquoted.

Compute with integer cents; do not use floating point.

## Worked example
today 9; VAC-550 ours 1000: quotes Corner Hardware 800 (day 4, age 5, fresh), Station Stores 750 (day 1, age 8, stale) -> match Corner Hardware 8.00 (saving 200). MOP-021 ours 1500: PriceRight 1300 (age 1) -> 13.00 (saving 200). CLK-777 ours 2500: HomeHub 2600 is higher -> skipped. Savings tie, so sku order puts MOP-021 first:

```csv
sku,store,price
MOP-021,PriceRight,13.00
VAC-550,Corner Hardware,8.00
```

## Before finishing
Re-read the file: header present, every row passes the age and strictly-lower checks, order follows the rule above.
