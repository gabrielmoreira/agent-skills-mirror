---
name: loyalty-points
description: Compute weekly garden-centre points-card totals from input.json (purchases array of {member, cents}) and write loyalty-points.csv beside it. Use whenever asked for loyalty points, points card totals, or member points from purchase data of this shape, even if the rules aren't restated.
---

# Loyalty points

Read `input.json` in the working folder and write `loyalty-points.csv` in the same folder. You can't run code, so do the arithmetic by hand, carefully.

## Rules (derived from the worked examples)

1. **Points are earned per purchase, not on the member's total.** Rounding happens on each purchase, so summing cents first gives wrong answers.
2. For each purchase: `base = floor(cents / 100)` (whole dollars; drop the remainder, never round up). 99 cents -> 0, 4999 -> 49.
3. **Big-purchase doubling:** if that single purchase is `cents >= 5000` (50.00 or more), points for that purchase = `base * 2`. Otherwise points = `base`. 5000 -> 100, 4999 -> 49, 5099 -> 100, 12050 -> 240. Purchases are never combined to reach the threshold.
4. A member's points = sum of the points of all their purchases. Group by the exact `member` string.
5. Every member with at least one purchase appears, including those with 0 points.

## Procedure

1. Read input.json. List each purchase with its points (steps 2-3).
2. Total per member.
3. Sort by points descending; break ties by member name ascending (A-Z). Example: Dee 20 before Eve 20.
4. Write the CSV: first line `member,points`, then one `name,points` line per member, `\n` line endings, no spaces, no extra columns, no blank lines. Points are plain integers. If a name contains a comma or quote, wrap it in double quotes (doubling inner quotes).
5. If `purchases` is empty, write just the header line.

## Check against an example

Purchases Ana 1299, Ben 5000, Ana 4250, Cal 899, Ben 349:
Ana 12+42=54; Ben 100+3=103; Cal 8. Output:

```csv
member,points
Ben,103
Ana,54
Cal,8
```

Before finishing, re-verify each member's sum and the sort order.
