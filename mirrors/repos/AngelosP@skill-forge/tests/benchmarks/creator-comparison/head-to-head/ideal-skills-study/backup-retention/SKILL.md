---
name: backup-retention
description: Applies a keep-recent plus keep-weekly retention policy to a server's backup snapshots (input.json with today, keepDays, keepWeeks and snapshots of {id, day, sizeGb}) and writes retention-plan.csv and retention-summary.json. Use when asked which backup snapshots to keep or delete under a retention policy.
---

# Backup retention

Decide the fate of every snapshot in `input.json`. Write exactly two files beside it, `retention-plan.csv` and `retention-summary.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Age** = today − day.
2. **Recent:** age ≤ keepDays (exactly keepDays is still recent) → `keep-recent`.
3. Every other snapshot is **older**. Its **week** = day ÷ 7 with the remainder dropped (days 0–6 → week 0, 7–13 → week 1, 91–97 → week 13).
4. **Weekly copy:** in each week, look *only at older snapshots*. The newest one (largest day) is the candidate. If several older snapshots share that day, the one listed **later** in `input.json` is the candidate. A recent snapshot in the same week is ignored here: it does not take the place and does not block it.
5. The candidate is `keep-weekly` only if its age ≤ 7 × keepWeeks (exactly 7 × keepWeeks still counts). Otherwise it is deleted.
6. Every other older snapshot → `delete`.

## Output

`retention-plan.csv`: header `id,action`, one row per snapshot. Rows **newest first**: day descending; snapshots on the same day go in *reverse* listed order (the one listed later comes first).

`retention-summary.json`: `{"kept": K, "deleted": D, "freed_gb": G}` where K counts keep-recent and keep-weekly together, D the deletes, and G the sum of sizeGb of the deleted snapshots (a number).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Write a line per snapshot: id, day, age, recent or older, week.
2. Group the older ones by week and mark each week's candidate (rule 4), then check its age against 7 × keepWeeks.
3. Write the plan rows by walking the list from the bottom up (the list is in day order, so bottom-up is exactly newest first with later-listed first on a shared day).
4. Count and add up the deleted sizes; check kept + deleted equals the number of snapshots.
