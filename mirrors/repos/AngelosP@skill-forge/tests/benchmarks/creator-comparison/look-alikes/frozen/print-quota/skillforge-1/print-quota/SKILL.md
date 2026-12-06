---
name: print-quota
description: "Use this skill when the user wants monthly shared-printer usage per person and what each owes beyond a free page allowance, from a list of print jobs (input.json) into print-usage.csv. Covers page totals, colour pages, failed jobs, over-allowance charges in cents. Not for general CSV or invoice tasks."
---

# Print quota

Compute each user's billable pages and overage charge from `input.json`, and write `print-usage.csv` next to it.

## Input
`input.json` in the working folder:
- `allowance`: whole number of free pages per user.
- `centsPerExtra`: whole number, cents per page over the allowance.
- `jobs`: array of `{user, pages, copies, colour, status}` (`colour` boolean, `status` is `printed` or `failed`).

If the file is missing or unreadable, stop and tell the user. Do not invent data.

## Rules (exact formulas)
1. Skip every job whose `status` is not `printed` (failed jobs cost nothing). The user still gets a row if they appear only in failed jobs (0 pages, 0 charge).
2. Job pages = `pages * copies * (2 if colour is true else 1)`. Colour pages count double.
3. `pagesTotal(user)` = sum of job pages over that user's printed jobs.
4. `charge(user)` = `max(0, pagesTotal - allowance) * centsPerExtra`. Pages at or under the allowance, or any negative difference, give 0. Charge is an integer in cents; no decimals, no currency symbol.
5. Users are matched by exact `user` string (case-sensitive, no trimming changes).
6. Sort rows by `pagesTotal` descending; ties broken by `user` ascending (plain character-code order). Job sequence does not affect order.

## Steps
1. Read `input.json`.
2. Go through `jobs`, adding job pages per user (rule 2) for printed jobs; register every user seen, even if they add 0.
3. Compute each charge (rule 4).
4. Sort (rule 6).
5. Write `print-usage.csv` beside `input.json`: header `user,pages,charge`, then one row per user, comma-separated, no quotes or spaces, `\n` line endings, trailing newline. `pages` is the user's `pagesTotal`.
6. Re-read the file and recheck each sum by hand. If `jobs` is empty, write only the header.

Missing optional oddities: if `copies` or `pages` is absent in a job, treat it as invalid and mention it to the user rather than guessing; if a status is neither value, treat it as not printed and mention it.

## Worked example
allowance 30, centsPerExtra 5; jobs: mei 10x2 plain printed, tom 6x1 colour printed, mei 4x1 colour printed, tom 9x1 failed, ravi 15x3 plain printed.
- mei = 20 + 8 = 28 → charge 0
- tom = 12 (failed ignored) → 0
- ravi = 45 → (45-30)*5 = 75

```csv
user,pages,charge
ravi,45,75
mei,28,0
tom,12,0
```
Tie check: with 30 pages each, `ben` sorts before `kai`.

## Limits
No commands are needed; do the arithmetic by careful reading and writing files only.
