---
name: clearance-markdowns
description: Prices a gift shop's slow-selling stock for the clearance rail (input.json with items of {sku, priceCents, weeks}) and writes clearance.csv with each marked-down item's old and new price. Use when asked to work out clearance or markdown prices from how long stock has been on the shelf.
---

# Clearance markdowns

Read `items` from `input.json` and write exactly one file beside it: `clearance.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Markdown by weeks in stock:**
   - **8 weeks or more:** 50% off.
   - **4 to 7 weeks:** 25% off.
   - **Under 4 weeks:** not marked down and **not listed** at all.
   - Exactly 4 and exactly 8 weeks count.
2. **Taken off the original price:** 50% is half the ticket price, not 25% and then another 25%.
3. **Rounding:**
   - Work out the reduced price exactly.
   - Round it **down** to a multiple of 5 cents, never up and never to the nearest: 1498.5 → 1495 and 1124.25 → 1120.
   - A price that is already a multiple of 5 stays as it is: 1200 → 1200.
4. **clearance.csv:**
   - header `sku,was,now`;
   - one row per marked-down item;
   - `was` is the ticket price and `now` is the clearance price, both in dollars with two decimals and no sign;
   - rows ordered by sku in ASCII order, not input order.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

For each item:
- For 25% off, multiply the price by 75 and divide by 100. For 50% off, halve it.
- Then drop down to the next multiple of 5 cents.

Sort the listed items by sku and write the file.
