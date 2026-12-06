---
name: price-match
description: Work out which shelf prices a homeware shop should match against rival stores' reported prices, and write price-matches.csv. Use whenever a task mentions input.json with today, products (sku, ourCents) and quotes (sku, store, cents, day), price matching, competitor or rival quotes, or price-matches.csv, even if the skill is not named.
---

# Price match

Read `input.json` and write `price-matches.csv` in the same folder. You cannot run code, so work through the steps by hand and check your arithmetic.

## Rules (inferred from the worked examples)

For each product in `products`:

1. **Candidate quotes** are quotes with the same `sku` that are:
   - **Fresh**: age = `today - day` is 0 to 7 inclusive. A quote 7 days old counts; 8 days old is stale and ignored. A quote with a `day` after `today` is invalid, so ignore it.
   - **Strictly cheaper**: `cents < ourCents`. An equal or higher price is never matched.
2. Judge freshness and price per quote *before* choosing. A stale quote must never win, even if it is the cheapest. Likewise, ignore a cheaper quote once it is stale and fall back to the cheapest remaining fresh one.
3. If no candidates remain, leave the product out entirely.
4. Otherwise pick the candidate with the lowest `cents`. If tied, take the most recent (highest `day`), then the store name that sorts first alphabetically.
5. Ignore quotes whose sku is not in `products`.

## Output

`price-matches.csv`, header first, exactly:

```
sku,store,price
```

One row per matched product: `sku`, the chosen store, and the price as dollars with exactly two decimals (`cents / 100`; 1999 -> `19.99`, 800 -> `8.00`, 4599 -> `45.99`). No currency symbol or thousands separator. Compute from integer cents to avoid rounding slips.

**Row order**: biggest saving first, where saving = `ourCents - cents`. Break ties by sku ascending (A to Z). Example: savings of 451 and 250 give the 451 row first; two rows saving 200 are ordered by sku. Do not use input order.

If a store name contains a comma or quote, wrap it in double quotes (and double any inner quotes). Use one row per line, a trailing newline, and no blank lines. If nothing matches, write only the header line.

## Check before finishing

- Every row's quote has age 0-7 and is strictly below our price.
- No product appears twice.
- Rows are sorted by saving descending, then sku.
- Prices have two decimals.

## Worked check (today = 20)

KTL-204 ours 2450: Big Box 1899 is 10 days old (stale, ignored); HomeHub 1999 is 7 days old (fresh) -> `KTL-204,HomeHub,19.99`. FAN-118 ours 1299: Northgate 1049 (age 6) beats ValueMart 1149 -> `FAN-118,Northgate Market,10.49`. BLN-310 ours 899 vs quote 899: equal, so no match. Rows are ordered by saving: 451 then 250.
