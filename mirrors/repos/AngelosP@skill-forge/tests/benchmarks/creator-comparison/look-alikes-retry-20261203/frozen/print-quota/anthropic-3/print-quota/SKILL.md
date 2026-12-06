---
name: print-quota
description: Compute per-user shared-printer usage and charges from an input.json of print jobs (allowance, centsPerExtra, jobs with user/pages/copies/colour/status) and write print-usage.csv beside it. Use whenever asked about office printer usage, print quotas, what each person owes for printing, or to produce print-usage.csv.
---

# print-quota

Read `input.json` in the working folder and write `print-usage.csv` in the same folder. You cannot run code, so do the arithmetic by hand, carefully, and write the file with the file-writing tool.

## Rules (derived from the worked examples)

1. **Only jobs with status `printed` count.** Ignore `failed` jobs entirely: no pages, no charge.
2. **Pages for a job** = `pages × copies`, and **doubled if `colour` is true** (colour pages count as 2 each).
   - e.g. pages 4, copies 1, colour true → 8; pages 10, copies 2, colour false → 20; pages 5, copies 5, colour true → 50.
3. **User total** = sum of the job pages above across all of that user's printed jobs.
4. **Charge (cents)** = `max(0, total − allowance) × centsPerExtra`. Only pages beyond the allowance are charged; at or under the allowance the charge is 0.
5. **One row per user.** A user who appears only in failed jobs still gets a row, with pages 0 and charge 0. Treat user names as exact strings (don't change case or trim beyond what is in the file).
6. **Row order:** total pages descending; ties broken by user name ascending (alphabetical, plain character order). Do not use order of appearance for ties.

## Procedure

1. Read `input.json`. Note `allowance` and `centsPerExtra`.
2. Go through `jobs` one by one. For each printed job, add its pages (rule 2) to that user's running total; make sure every user seen (even with only failed jobs) is listed.
3. Compute each charge (rule 4).
4. Sort (rule 6).
5. Write `print-usage.csv` beside `input.json` with exactly this format: header line `user,pages,charge`, then one line per user `name,pages,charge`, plain integers, no spaces, no quotes, newline-terminated lines.
6. Re-check: recompute each total a second time from the jobs and confirm sort order and charges.

## Worked check

allowance 30, 5¢/extra: mei = 10×2 + 4×1×2 = 28 → 0; tom = 6×2 = 12 (failed job ignored) → 0; ravi = 15×3 = 45 → (45−30)×5 = 75. Sorted: ravi, mei, tom.

Ties: with ben 30 and kai 30, ben comes first (alphabetical), even if kai appeared earlier in the jobs.

```csv
user,pages,charge
ravi,45,75
mei,28,0
tom,12,0
```
