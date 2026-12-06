---
name: price-match
description: Decide which shelf prices a homeware shop will match against rival stores' reported quotes, and write price-matches.csv from input.json (today, products, quotes). Use whenever the task involves input.json with products/quotes, competitor price matching, or producing price-matches.csv.
---

# Price match

Read `input.json` (fields: `today`, `products[{sku, ourCents}]`, `quotes[{sku, store, cents, day}]`) and write `price-matches.csv` in the same folder. You cannot run code, so work through it by hand, carefully.

## Rules (derived from the worked examples)

1. **Fresh quotes only.** age = today - day. Keep a quote only if age <= 7 (a 7-day-old quote counts; an 8-day-old one does not). Discard older quotes entirely, even if they are the cheapest.
2. **Must undercut us.** Keep a quote only if its `cents` is strictly less than that product's `ourCents`. Equal or higher prices are ignored.
3. **Only our products.** Ignore quotes whose sku is not in `products`.
4. **Best quote per product.** Among the quotes still standing for a sku, choose the lowest `cents`. If tied, choose the most recent (largest day), then the store name alphabetically. A product with no surviving quote is not matched and gets no row.
5. **Price charged** = the chosen quote's cents, written in dollars with exactly two decimals (1999 -> 19.99, 800 -> 8.00, 1049 -> 10.49). Do the conversion as integer division: dollars = cents div 100, remainder zero-padded to 2 digits.

## Row order

Sort rows by saving descending, where saving = ourCents - chosen cents (in cents, not percent). Break ties by sku ascending (plain alphabetical). Checking against the examples: Example 1 gives KTL-204 (saving 451) before FAN-118 (250); Example 2 has a 200/200 tie, so MOP-021 precedes VAC-550.

## Output format

- First line exactly `sku,store,price`, then one line per matched product: `sku,store,price`.
- No quotes, no spaces around commas, no currency symbol, newline-separated. If a store name contained a comma, wrap that field in double quotes.
- If nothing qualifies, the file contains only the header line.

## Procedure

1. Read the file; note `today`.
2. For each product, list its quotes with age and compare to ourCents; apply rules 1-2, writing down the survivors.
3. Pick the winner per rule 4; compute saving and price string.
4. Sort, write the file, and re-read it once to check header, ordering, and decimals.

## Worked check (Example 2, today 9)
VAC-550 (1000): Corner Hardware 800 age 5 OK; Station Stores 750 age 8 stale -> Corner 8.00, saving 200.
MOP-021 (1500): PriceRight 1300 age 1 -> 13.00, saving 200.
CLK-777 (2500): HomeHub 2600 is higher -> no row.
Result: MOP-021 then VAC-550 (tie on saving, sku order).
