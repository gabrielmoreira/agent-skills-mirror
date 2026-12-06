---
name: print-quota
description: Compute monthly shared-printer usage and charges per user from input.json (allowance, centsPerExtra, jobs) and write print-usage.csv. Use whenever asked for printer usage, print quota, page allowance, or what each person owes for printing.
---

# print-quota

Read `input.json` in the working folder and write `print-usage.csv` in the same folder. You cannot run code, so do the arithmetic by hand, carefully, and write the file with the file-writing tool.

## Rules (derived from the worked examples)

1. **Skip failed jobs.** Only jobs with `status` = `printed` count. Failed jobs add nothing.
2. **Pages per job** = `pages * copies`, and **doubled if `colour` is true** (a colour page counts as 2 pages).
   Example: pages 4, copies 1, colour true → 8. Pages 5, copies 5, colour true → 50.
3. **User total** = sum of the job pages for that user across all their printed jobs. Match user names exactly as written.
4. **Charge (cents)** = `max(0, total - allowance) * centsPerExtra`. Only pages beyond the allowance are charged; at or under the allowance the charge is 0. Charge is a whole number of cents, with no decimals or currency symbols.
5. **One row per user** who appears anywhere in `jobs`, including users whose jobs all failed (total 0, charge 0).
6. **Row order:** total pages descending; ties broken by user name ascending (alphabetical). Job order does not matter. (Example: ben and kai both have 30 → ben first.)

## Output format

Exactly this header, then one line per user, comma-separated, no spaces, no quotes, newline after each line:

```
user,pages,charge
```

`pages` is the user's total from rule 3 (the counted pages, not the pages over the allowance).

## Procedure

1. Read input.json; note `allowance` and `centsPerExtra`.
2. Go through the jobs one by one, writing a running tally per user. Ignore failed jobs. Add `pages*copies*(2 if colour else 1)`.
3. Compute each charge with rule 4.
4. Sort per rule 6.
5. Write print-usage.csv. Recheck each total by re-adding it before writing.

## Check against an example

allowance 30, 5c/extra: mei = 10*2 + 4*2 = 28 → 0; tom = 6*2 = 12 (failed 9 ignored) → 0; ravi = 15*3 = 45 → (45-30)*5 = 75. Output order: ravi, mei, tom.
