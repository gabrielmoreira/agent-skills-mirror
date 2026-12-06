---
name: print-quota
description: "Use this skill when the user wants to work out how much each person has used the shared office printers this month and what they owe, from a printer job log (input.json with allowance, centsPerExtra and jobs), producing a per-user print-usage.csv of pages and charge in cents."
---

# Print quota

Compute each user's billable pages and charge from a job log and write `print-usage.csv`. Do the arithmetic by hand, carefully; no commands are needed.

## When to use
- Request: monthly printer usage / amount owed per person, from `input.json` in the working folder.
- Not for other reports (per-job listings, cost by colour, totals only) or other file shapes.

## Input
`input.json`: `allowance` (whole number, free pages per user), `centsPerExtra` (whole number, cents per page over allowance), `jobs` (array in send order) of `{user, pages, copies, colour, status}`.

If the file is missing or unreadable, stop and tell the user. Do not invent data.

## Rules
1. Only jobs with `status` = `"printed"` count. `"failed"` jobs are ignored entirely.
2. Billable pages of a job = `pages * copies * (colour ? 2 : 1)`. A colour page counts double.
3. A user's `pages` = sum of billable pages over their counted jobs.
4. `charge` = `max(0, pages - allowance) * centsPerExtra` (integer cents). Pages at or below the allowance, or zero, give 0; never negative.
5. One row per distinct user name appearing anywhere in `jobs`, matched exactly (case-sensitive). A user whose jobs all failed still gets a row with `pages` 0 and `charge` 0.
6. Row order: `pages` descending; ties broken by `user` ascending (plain character-code order, so `"ash"` < `"cora"`). Send order and first appearance do not matter.

## Steps
1. Read `input.json`.
2. Go through `jobs` in order; skip failed ones; add billable pages to a running total per user (register every user, even with a failed job).
3. Compute each charge with rule 4.
4. Sort per rule 6.
5. Write `print-usage.csv` beside `input.json`.
6. Re-check: re-add each user's pages from the jobs, confirm the row count equals the number of distinct users, and confirm the sort order.

## Output format
- Header line exactly `user,pages,charge`.
- Then one line per user: `name,pages,charge`, plain integers, no quotes, no spaces, no currency symbols.
- Comma-separated, `\n` line endings, trailing newline after last row.
- If `jobs` is empty, the file contains only the header.
- If a user name contains a comma or quote, wrap it in double quotes and double inner quotes (standard CSV).

## Worked example
allowance 30, centsPerExtra 5:
- mei: printed 10x2 plain = 20, printed 4x1 colour = 8 → 28 pages, charge 0
- tom: printed 6x1 colour = 12; failed job ignored → 12, charge 0
- ravi: 15x3 plain = 45 → (45-30)*5 = 75

```csv
user,pages,charge
ravi,45,75
mei,28,0
tom,12,0
```

## Ambiguity
If a job has a missing/unknown field (e.g. status other than printed/failed), treat any status other than `"printed"` as not counted, and mention it in your reply. Do not ask questions.
