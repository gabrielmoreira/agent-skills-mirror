---
name: unit-price-labels
description: Works out the comparison (unit) price for each grocery shelf ticket (input.json with items of {sku, priceCents, count, size, unit}) and writes shelf-labels.csv with the price per 100g, 100ml, 1kg or 1l. Use when asked to print comparison prices or unit prices on shelf labels.
---

# Unit price labels

Read `items` from `input.json` and write exactly one file beside it: `shelf-labels.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Total amount:** total = `count × size`, in grams or millilitres. Never use `size` alone.
2. **What it is per:**
   - When the total is **more than 1000**, the price is per `1kg` (unit g) or per `1l` (unit ml).
   - At **1000 or less**, the price is per `100g` or `100ml`.
   - A total of exactly 1000 is per 100.
3. **Price:**
   - Per 100: `priceCents × 100 ÷ total`.
   - Per 1kg or 1l: `priceCents × 1000 ÷ total`.
   - Round to the nearest whole cent. An exact half cent rounds **up**: 150.5 → 151.
4. **shelf-labels.csv:**
   - header `sku,unit_price,per`;
   - one row per item, in **input order** (not sorted);
   - `unit_price` in dollars with two decimals and no sign;
   - `per` is exactly one of `100g`, `100ml`, `1kg`, `1l`.

## Examples

- 6 × 250 ml at 899 makes 1500 ml, so the price is per 1l: 899 × 1000 ÷ 1500 = 599.3, which gives `5.99,1l`.
- 1 × 1000 g at 455 is per 100g: 45.5 rounds to 46, which gives `0.46,100g`.
- 2 × 100 g at 301 makes 200 g: 150.5 rounds up to 151, which gives `1.51,100g`.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

For each item, write the total, the base (100 or 1000), the exact quotient and the rounded cents, then write the rows in input order.
