---
name: stop-departure-board
description: Build a bus stop departure screen (board.csv) from input.json containing "now" and a "departures" array of {route, to, due, lateMin}. Use whenever asked to produce a departure board, next-buses list, or live arrivals screen from timetable plus lateness data, including cancelled buses (lateMin null). Works by hand, no scripts needed.
---

# Stop departure board

Read `input.json` in the working folder and write `board.csv` in the same folder. Do the arithmetic carefully by hand, in minutes.

## Rules (derived from the worked examples)

1. **Drop cancelled buses**: any departure with `lateMin` null.
2. **Expected time** = `due` + `lateMin` minutes. Convert to minutes since midnight (HH*60+MM), add, and convert back to zero-padded `HH:MM`. Example: 18:20 + 5 = 18:25; 14:15 + 4 = 14:19; 11:58 + 12 = 12:10 (carry over the hour).
3. **Drop buses already gone**: keep a bus only if expected >= now. A bus expected exactly at `now` stays (17:32 + 8 = 17:40 with now 17:40 is shown). Judge by the expected time, not the timetabled `due`: a bus due before now but running late can still be shown, and a bus due after now is not helped by being on time if its expected time is earlier than now (never happens, lateness is >= 0).
4. **Max two per route**: for each route, keep only its two earliest remaining buses by expected time. Third and later buses of that route are left off, however soon they are. Apply this after steps 1-3 (cancelled or gone buses do not use up a slot).
5. **Sort** all kept rows by expected time ascending. Ties (same expected time) are ordered by route number ascending, compared numerically (45 before 80, 33 before 61). Do not use input order.
6. Output columns: `route,to,expected`. `to` is copied from the input. Header line first, one row per bus, no quotes unless a destination contains a comma (then wrap it in double quotes). No blank trailing rows. If no buses remain, write only the header.

## Procedure

1. Read input.json. Note `now`.
2. Write a scratch list: for every departure, compute expected (skip null lateMin).
3. Remove expected < now.
4. Group by route; within each, sort by expected and keep the first two.
5. Sort the survivors per rule 5.
6. Write board.csv with header `route,to,expected`.
7. Re-check: every row's expected >= now, no route appears more than twice, rows are in time order, the minutes arithmetic is right.

## Worked check (example 3, now 12:00)

Expected: 80→12:05, 45 cancelled, 80→12:10, 45→12:10, 19→13:45, 19→14:19, 19 (11:50+5)→11:55 gone.
Sorted, tie at 12:10 broken by route 45 then 80:

```
route,to,expected
80,Hospital,12:05
45,Ferry Terminal,12:10
80,Hospital,12:10
19,University,13:45
19,University,14:19
```
