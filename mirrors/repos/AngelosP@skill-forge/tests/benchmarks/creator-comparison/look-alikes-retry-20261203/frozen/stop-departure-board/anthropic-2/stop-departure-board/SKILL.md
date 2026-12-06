---
name: stop-departure-board
description: Build a bus-stop departure screen (board.csv) from an input.json containing "now" and a "departures" array of {route, to, due, lateMin}. Use whenever asked to produce the next-buses board, live departures list, or expected arrival times from timetabled times plus lateness, including cancelled buses (lateMin null).
---

# Stop departure board

Read `input.json` in the working folder and write `board.csv` in the same folder. You cannot run code, so do the arithmetic by hand, carefully, following the steps below. These rules were derived from worked examples and reproduce them exactly.

## Steps

1. **Drop cancelled buses**: any departure with `lateMin` null is never shown.
2. **Compute expected time** = `due` + `lateMin` minutes. Convert to minutes since midnight (HH*60+MM), add lateMin, convert back. Example: 17:55 + 8 → 18:03; 13:58 + 7 → 14:05 (carry over the hour). Output as zero-padded 24-hour `HH:MM`.
3. **Drop departed buses**: keep only those whose expected time is >= `now`. A bus expected exactly at `now` is still shown (17:32 + 8 = 17:40 with now 17:40 stays); one expected before `now` is gone. Judge by expected time, not the timetabled `due` (a bus due before now but running late is still coming; a bus due after now is never dropped for being on time).
4. **Keep at most 2 per route**: group the remaining departures by route, order each group by expected time, and keep only the 2 earliest. The cap is per route, not for the whole screen; the board may have any number of rows. A route with 0 or 1 remaining buses just shows those.
5. **Sort the whole board** by expected time ascending. If two rows share the same expected time, order by route number ascending (numeric, so 45 before 80, 33 before 61).
6. **Write board.csv**:
   ```
   route,to,expected
   14,Harbour Road,17:40
   ```
   Header line exactly `route,to,expected`, then one row per kept departure, with `route` and `to` copied from the input and `expected` as computed (not the `due`). No quotes unless a value contains a comma, no spaces around commas, newline after each line. If nothing remains, write only the header.

## Checks before writing

- Re-verify each addition and each comparison against `now` (do them as minutes if unsure).
- Input order is arbitrary; never rely on it.
- Each route always has the same destination, so `to` is consistent per route.
- Confirm no cancelled bus and no more than 2 rows per route are present.

## Worked check (now 12:00)

Route 80: 11:55+10=12:05, 12:10 → both kept. Route 45: 12:00 cancelled (dropped), 11:58+12=12:10 kept. Route 19: 11:50+5=11:55 departed (dropped), 13:45, 14:15+4=14:19 kept. Sorted: 80@12:05, then the 12:10 tie → 45 before 80, then 19@13:45, 19@14:19.
