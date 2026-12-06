---
name: stop-departure-board
description: Build board.csv (the bus stop screen listing) from input.json containing "now" and a "departures" array of {route, to, due, lateMin}. Use whenever asked to produce a departure board, next-buses screen, or live arrivals list from timetable times plus lateness, including cancelled buses (lateMin null).
---

# Stop departure board

Read `input.json` in the working folder, write `board.csv` next to it. You can't run code, so do the arithmetic by hand, carefully, following the steps below.

## Steps

1. **Expected time per departure** = `due` + `lateMin`, in minutes since midnight (HH*60+MM). Example: 11:55 + 10 = 12:05. Carry over hours properly (08:55 + 3 = 08:58; 13:58 + 4 = 14:02).
2. **Drop cancelled buses**: `lateMin` is null. They never appear.
3. **Drop buses already gone**: keep only those whose expected time is >= `now`. A bus expected exactly at `now` stays. Judge by the *expected* time, not `due`: a bus due 17:32 but 8 late is expected 17:40 and is still shown at 17:40; a bus due 17:36 and 2 late (17:38) is gone at 17:40.
4. **Keep at most 2 per route**: for each route, sort its remaining buses by expected time and keep only the 2 earliest. Apply this after steps 2 and 3, so cancelled or departed buses don't use up the 2 slots. Rank by expected time, not by `due`.
5. **Merge and sort** all kept rows by expected time ascending. Break ties by route number ascending (numerically, e.g. 33 before 61, 9 before 45). If still tied, keep input order.
6. **Write `board.csv`**: header line `route,to,expected`, then one line per row: route, destination as given, expected time as zero-padded 24-hour `HH:MM`. Comma separators, no spaces, no extra columns, newline-terminated lines. If the destination contains a comma or quote, wrap it in double quotes. If no rows remain, write just the header.

If an expected time passes 24:00, still sort by total minutes and print the hour modulo 24.

## Worked check (now 12:00)
Route 80: 11:55+10=12:05, 12:10 -> both kept. Route 45: 12:00 cancelled; 11:58+12=12:10 kept. Route 19: 11:50+5=11:55 gone; 13:45 and 14:15+4=14:19 kept.
Sorted: 80 12:05; 45 12:10; 80 12:10 (tie: 45 before 80); 19 13:45; 19 14:19.

## Before finishing
Recheck each addition, confirm no route has more than 2 rows, nothing is before `now`, no cancelled bus appears, and ordering is correct.
