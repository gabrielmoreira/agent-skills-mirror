---
name: backup-retention
description: Apply a snapshot backup retention policy (keepDays recent window plus one weekly copy per week up to keepWeeks) to input.json and write retention-plan.csv and retention-summary.json. Use whenever the user asks to prune, thin, rotate or apply retention to a server's backup snapshots, or mentions keepDays, keepWeeks, keep-recent, keep-weekly, or freed_gb, even if they don't say "retention policy".
---

# Backup retention

You can only read and write files, so work the policy out by hand, carefully, and write the two output files. Do not skip the verification step at the end; arithmetic slips are the usual failure.

## Input

`input.json` in the working folder: `today`, `keepDays`, `keepWeeks` (whole numbers) and `snapshots`, an array of `{id, day, sizeGb}` in the order taken (day never decreases down the list; several snapshots may share a day; ids are unique).

## Procedure

1. Read input.json. Compute `weeklyLimit = 7 * keepWeeks`.

2. Build a working table in input order, one line per snapshot, with index i (0 = first listed), id, day, sizeGb, and:
   - `age = today - day`
   - `week = floor(day / 7)` (integer division, remainder dropped; days 0-6 -> 0, 7-13 -> 1, 98-104 -> 14).

3. Classify recent: if `age <= keepDays` the snapshot is **keep-recent** (exactly keepDays is recent). An age of zero or negative is also recent. Everything else is "older".

4. Weekly copies, considering ONLY older snapshots:
   - Group the older snapshots by week. Recent snapshots are ignored here: they neither occupy a week nor block an older snapshot in the same week.
   - In each group pick the newest: largest day; if several share that day, the one with the largest index i (listed later).
   - That pick is **keep-weekly** only if its `age <= weeklyLimit` (equal still qualifies). If it fails this test, the week gets no weekly copy. Do not fall back to another snapshot in that group: all others are older still, so they would fail too.
   - Since input is sorted by day, the pick is simply the last-listed older snapshot of the week.

5. Every older snapshot that is not a weekly copy is **delete**.

6. Output order: day descending; for the same day, later-listed first. Because input never decreases in day, this is exactly the input list reversed (last listed first). Write rows in that order.

## Output files (same folder as input.json)

`retention-plan.csv`: header line `id,action`, then one row per snapshot, e.g.
```
id,action
snap-9,keep-recent
snap-7,keep-weekly
snap-3,delete
```
No quoting, no extra columns, no blank lines in the middle. Use ids exactly as in the input. An empty snapshot list gives only the header.

`retention-summary.json`: exactly these three keys, all JSON numbers:
```json
{"kept": 3, "deleted": 1, "freed_gb": 40}
```
- kept = count of keep-recent + keep-weekly
- deleted = count of delete
- freed_gb = sum of sizeGb over delete rows only (0 if none)

## Verify before finishing

- Row count equals number of snapshots; every id appears once.
- kept + deleted equals the snapshot count.
- For each week that has at least one older snapshot, at most one keep-weekly exists, and it is the latest-listed older snapshot of that week; and it has age <= 7*keepWeeks.
- Re-add the sizeGb of the delete rows a second time to confirm freed_gb.
- Rows are in reverse input order.

## Worked example

today=100, keepDays=7, keepWeeks=4 (weeklyLimit 28).
- day 93: age 7 -> keep-recent.
- day 92: age 8, older; week 13 (91-97); newest older in week 13 -> keep-weekly (the recent day-93 snapshot doesn't matter).
- day 72: age 28, week 10; if it is the newest older of week 10 -> keep-weekly (28 <= 28).
- day 71: same week 10, not newest -> delete.
- day 69: age 31, week 9; newest older of its week but 31 > 28 -> delete.
