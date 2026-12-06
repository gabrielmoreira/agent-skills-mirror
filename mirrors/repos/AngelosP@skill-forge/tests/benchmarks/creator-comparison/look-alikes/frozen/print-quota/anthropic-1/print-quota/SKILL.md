---
name: print-quota
description: Compute per-user shared-printer usage and overage charges from an input.json (allowance, centsPerExtra, jobs[{user,pages,copies,colour,status}]) and write print-usage.csv beside it. Use whenever the task is about office printer usage, print quotas, print allowances, or what each person owes for printing, even if the files are named differently.
---

# Print quota

Work by hand, carefully; no scripts can be run. Read `input.json`, write `print-usage.csv` in the same folder.

## Rules (derived from the worked examples)

1. **Ignore failed jobs entirely.** Only jobs with `status` = `printed` count.
2. **Pages for a job** = `pages` × `copies`, then **doubled if `colour` is true** (a colour page counts as 2 pages).
3. **User's pages** = sum of job pages over all their printed jobs. Users are matched by exact `user` string.
4. **Charge (cents)** = `max(0, userPages − allowance) × centsPerExtra`. The allowance is per user and applies to the total, not per job. Charge is a whole number, no currency symbol or decimals.
5. **One row per user who appears in any job**, including users whose jobs all failed (pages 0, charge 0).
6. **Row order**: pages descending; ties broken by user name ascending (alphabetical, plain character order). Input order does not matter. (Example 2: ben and kai tie at 30, ben first although kai sent jobs earlier.)

## Procedure

1. Read input.json; note `allowance` and `centsPerExtra`.
2. Go through jobs in order. For each printed job, write down `user: pages×copies (×2 if colour)` and add it to that user's running total. Skip failed jobs but still register the user with a total of 0 if new.
3. Compute each charge by rule 4. Double-check the arithmetic for each user a second time.
4. Sort by rule 6.
5. Write the file: header line `user,pages,charge`, then one line per user `name,pages,charge`, comma-separated, no spaces, no quotes (unless a name contains a comma or quote, then CSV-quote it), newline after each line. If there are no jobs, write only the header.

## Check against example 1

allowance 30, 5c. mei: 10×2=20 plus colour 4×1×2=8 → 28. tom: colour 6×2=12 (failed 9 ignored). ravi: 15×3=45 → (45−30)×5=75. Output:

```
user,pages,charge
ravi,45,75
mei,28,0
tom,12,0
```
