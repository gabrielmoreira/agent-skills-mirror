---
name: price-match
description: "Use this skill when a shop wants to decide which of its products to price-match against rival stores' reported prices, producing a list of items, the competitor to match and the new price. Covers weekly competitor price quotes, price-matching and shelf-price checks from input.json into price-matches.csv. Not for general price lists or discount calculation."
---

# Price match

Decide which products get a price match from staff-reported rival quotes, and write `price-matches.csv`.

## Input

`input.json` in the working folder:
- `today`: whole day number.
- `products`: array of `{sku, ourCents}` (our price in cents).
- `quotes`: array of `{sku, store, cents, day}` (rival price in cents seen on day `day`).

If `input.json` is missing or unreadable, tell the user and stop. Do not invent data.

## Rules

For each product, a quote is **eligible** only if all hold:
1. `quote.sku` equals the product's `sku` (exact match). Quotes for unknown SKUs are ignored.
2. Fresh: `age = today - day`, and `0 <= age <= 7`. Age 7 is accepted; age 8 or more is stale and ignored. Quotes dated in the future (age < 0) are ignored.
3. Strictly cheaper: `quote.cents < ourCents`. An equal or higher quote is ignored.
4. `quote.cents > 0`. Zero or negative prices are treated as invalid and ignored.

Per product:
- Among eligible quotes pick the lowest `cents`. Ties: the most recent `day` (largest), then store name alphabetically (case-sensitive ascending).
- If no eligible quote exists, the product is not in the output.
- Match price = chosen `cents`. `saving = ourCents - cents`.
- If a SKU appears twice in `products`, use the first entry.

Staleness is judged against each quote individually: a cheaper stale quote never beats a fresh eligible one.

## Steps

1. Read `input.json`.
2. For each product, apply the rules and select the winning quote (or none).
3. Sort the selected rows by `saving` descending (absolute cents, not percent). Ties: `sku` ascending.
4. Write `price-matches.csv` beside `input.json`.

## Output format

- First line exactly `sku,store,price`, then one row per matched product, `\n` line endings, no blank lines, no extra columns.
- `price` = `cents / 100` as plain decimal with exactly two decimals, a dot separator, no currency symbol, no thousands separators. Examples: 1999 -> `19.99`, 800 -> `8.00`, 5 -> `0.05`. Compute by integer division: whole = cents div 100, fraction = cents mod 100 padded to 2 digits.
- If a store name contains a comma or double quote, wrap it in double quotes and double any inner quotes. Otherwise write it as is.
- If nothing qualifies, the file contains only the header line.

## Worked example

today 9; VAC-550 ours 1000, MOP-021 ours 1500, CLK-777 ours 2500.
- VAC-550: Corner Hardware 800 (day 4, age 5) eligible; Station Stores 750 (day 1, age 8) stale. Pick Corner Hardware, saving 200.
- MOP-021: PriceRight 1300 (age 1), saving 200.
- CLK-777: quote 2600 is higher than ours, no match.
Saving tie at 200, so sort by sku: MOP-021 then VAC-550.

```csv
sku,store,price
MOP-021,PriceRight,13.00
VAC-550,Corner Hardware,8.00
```

## Ambiguity

When the input departs from the shape (missing fields, non-integer cents), skip the offending quote or product, still write the file, and mention what was skipped in your reply.
