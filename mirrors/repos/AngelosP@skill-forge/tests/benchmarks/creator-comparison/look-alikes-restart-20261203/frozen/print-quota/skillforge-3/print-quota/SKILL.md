---
name: print-quota
description: "Use this skill for working out how much each person has used the shared office printers this month and what they owe, from a print job log with an allowance and a per-page extra charge (input.json, producing print-usage.csv). Covers per-user page totals, colour pages, failed jobs, quota overage and charges in cents. Not for general billing or non-printing usage."
---

# Print quota usage and charges

## Inputs
Read `input.json` in the working folder:
- `allowance`: whole number, pages included per user.
- `centsPerExtra`: whole number, cents per page beyond the allowance.
- `jobs`: array of `{user, pages, copies, colour, status}`; `colour` is true/false, `status` is `printed` or `failed`.

If `input.json` is missing or lacks these fields, say so and stop; do not invent data.

## Rules (exact)
For each job:
- If `status` is `failed`, it counts as 0 pages (but the user still gets a row).
- Otherwise `jobPages = pages * copies * (2 if colour is true else 1)`. Colour pages count double.

For each user (match names exactly as written; do not trim or change case):
- `total = sum of jobPages over all that user's jobs`
- `charge = max(0, total - allowance) * centsPerExtra` (cents, integer). A total at or below the allowance, or zero, gives charge 0; never negative.

## Steps
1. Read `input.json`.
2. Go through `jobs` once, adding `jobPages` into a running total per user. Create the user at 0 on first sight, even for a failed job.
3. Compute each user's charge with the formula above.
4. Sort rows: `total` descending; ties broken by `user` ascending (plain alphabetical, by character code). Original job order is NOT used.
5. Write `print-usage.csv` beside `input.json`:
   - Header line exactly `user,pages,charge`
   - One line per user: `user,total,charge`, plain integers, no quotes, no spaces, `\n` line endings, trailing newline.
   - If `jobs` is empty, write only the header.
6. Re-check: add up each user's totals again, confirm the sort order and that every user appears once.

## Worked example
allowance 30, centsPerExtra 5; jobs: mei 10x2 mono printed, tom 6x1 colour printed, mei 4x1 colour printed, tom 9x1 mono failed, ravi 15x3 mono printed.
- mei = 20 + 8 = 28 → charge 0
- tom = 12 + 0 (failed) = 12 → charge 0
- ravi = 45 → (45-30)*5 = 75

```csv
user,pages,charge
ravi,45,75
mei,28,0
tom,12,0
```

Tie example: allowance 20, users ash and cora both 18 pages → `ash` row before `cora`.

## Ambiguity
- A user name containing a comma or quote: wrap that field in double quotes, doubling inner quotes.
- Any other unclear input: follow the rules above and note the choice in your reply.
