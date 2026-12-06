---
name: price-match
description: "Use this skill when a shop wants to match its shelf prices against rival stores' reported prices: deciding which items to price-match, which competitor to match and what price to charge, from staff-reported quotes in input.json, producing price-matches.csv. Not for raising prices, margin analysis or general price comparison reports."
---

# Price match

Decide which products get a competitor price match and write `price-matches.csv`.

## Inputs
`input.json` in the working folder:
- `today`: whole day number.
- `products`: array of `{sku, ourCents}` (our price in integer cents).
- `quotes`: array of `{sku, store, cents, day}` (rival price in cents, seen on day number `day`).

If `input.json` is missing or unreadable, stop and tell the user. Do not invent data.

## Rules
For each product:
1. Candidate quotes are those with the same `sku` and all of:
   - age = `today - day`, and `0 <= age <= 7` (age 7 counts, age 8 is stale; future-dated quotes with `day > today` are ignored).
   - `cents < ourCents` (strictly lower; an equal or higher price is never matched).
2. If there are no candidates, the product is not listed.
3. Otherwise pick the candidate with the lowest `cents`. Tie-break: most recent `day` (highest), then store name alphabetically.
4. Matched price = that quote's `cents`. Never use a stale quote even if it is cheaper; ignore quotes whose sku is not in `products`.
5. Savings = `ourCents - cents` (always > 0 for listed rows).

## Output
Write `price-matches.csv` beside `input.json`:
- Header line exactly: `sku,store,price`
- One row per matched product, sorted by savings descending, ties by sku ascending (plain character order).
- `price` = cents / 100 with exactly two decimals and a dot, no currency symbol: `cents` 1049 → `10.49`, 800 → `8.00`, 5 → `0.05`. Compute with integer division: whole = floor(cents/100), frac = cents mod 100 padded to 2 digits.
- Quote the store field (`"..."`) only if it contains a comma or double quote (double any inner quotes). Otherwise write it plain.
- Newline-terminated lines. If nothing matches, the file contains only the header.

## Steps
1. Read `input.json`.
2. For every quote, compute age and keep only valid candidates (rules above); write down the working per product.
3. Select the winner per product, compute savings.
4. Sort, format, write `price-matches.csv`.
5. Re-read the file and check the header, row count, two-decimal prices and ordering.

## Worked example
today 20; KTL-204 ours 2450, quotes Big Box Depot 1899 day 10 (age 10, stale), HomeHub 1999 day 13 (age 7, valid) → match HomeHub 19.99, savings 451. BLN-310 ours 899, ValueMart 899 → equal, skip. FAN-118 ours 1299: Northgate Market 1049 (age 6), ValueMart 1149 (age 1) → Northgate Market 10.49, savings 250.

```csv
sku,store,price
KTL-204,HomeHub,19.99
FAN-118,Northgate Market,10.49
```

## Ambiguity
- Missing or non-numeric fields on a quote: skip that quote and mention it in your reply.
- Duplicate skus in `products`: use the first occurrence.
