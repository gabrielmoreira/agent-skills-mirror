---
name: print-quota
description: Works out each office user's monthly printing and charge over a page allowance (input.json with allowance, centsPerExtra and jobs of {user, pages, copies, colour, status}) and writes print-usage.csv. Use when asked to total printer usage, apply a print allowance or quota, or charge people for printing over it.
---

# Print quota

Total every user's printing in `input.json`. Write exactly one file beside it, `print-usage.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Failed jobs count for nothing.** Only jobs with status `printed` count.
2. **A job's pages** = `pages` × `copies`.
3. **Colour counts double:** a colour job's pages × copies is multiplied by 2.
4. A user's **pages** = the sum over their printed jobs.
5. **Charge** in cents = (pages − `allowance`) × `centsPerExtra` when pages are over the allowance; 0 when pages are at or under it. Only the pages above the allowance are charged.

Examples: allowance 30, 5 cents: 45 pages → 15 × 5 = 75. Allowance 50, 4 cents: 52 pages → 2 × 4 = 8; 50 pages → 0.

## Output

`print-usage.csv` has the header `user,pages,charge` and one row per user who appears in `jobs` (even if all their jobs failed: pages 0, charge 0). Sort rows by pages, largest first; equal pages by user in ascending ASCII order (`ash` before `cora`).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Strike out failed jobs.
2. For each remaining job write pages × copies, doubled if colour.
3. Add up per user, then work out the charge.
4. Sort, breaking ties by name.
