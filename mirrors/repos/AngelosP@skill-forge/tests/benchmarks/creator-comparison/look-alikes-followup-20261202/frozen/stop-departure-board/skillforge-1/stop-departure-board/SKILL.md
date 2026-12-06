---
name: stop-departure-board
description: "Use this skill when the user wants a bus stop departure board or screen listing the next buses built from an input.json with now and departures (route, to, due, lateMin), written to board.csv with expected times, late buses adjusted, cancelled buses dropped and only the next couple per route. Not for full timetables or journey planning."
---

# Stop departure board

Turn `input.json` into `board.csv` (same folder) showing the buses the stop screen should display. Work by reading and writing files only; do the arithmetic by hand carefully.

## Input
`input.json`: `now` ("HH:MM", 24h) and `departures`: array of `{route, to, due, lateMin}`.
`lateMin` is minutes late (0 = on time) or `null` = cancelled.

## Steps
1. Convert `now` to minutes: `N = HH*60 + MM`.
2. For each departure, skip it if `lateMin` is `null` (cancelled).
3. Otherwise `E = HH*60 + MM of due + lateMin`.
4. Skip it if `E < N`. `E == N` is kept (leaving now). The bus has gone when its expected time is strictly before now; lateness, not the due time, decides this (a bus due 17:32 running 8 late is still shown at 17:40).
5. Group the remaining buses by `route`. Within each route sort by `E` ascending and keep only the first 2. Fewer than 2 is fine; zero means the route does not appear.
6. Merge all kept buses and sort by `E` ascending; break ties by route number ascending (compare as integers when both are numeric, otherwise as text). If still tied, keep input order.
7. Write `board.csv`.

## Output format
- Header line exactly `route,to,expected`, then one row per kept bus: `route,to,E`.
- `E` formatted `HH:MM`, zero-padded: hours = `floor(E/60)`, minutes = `E mod 60`. If `E >= 1440` (past midnight), use `E - 1440`.
- `to` is copied verbatim from the input. If it contains a comma or quote, wrap it in double quotes and double inner quotes.
- Newline after each line, no blank lines, no extra columns. If nothing remains, write only the header.

## Edge cases
- Empty `departures`: header only.
- Missing `lateMin`: treat as 0. Missing `now`, or an unparseable time: stop and tell the user rather than guess.
- Do not cap the total number of rows; the limit of 2 applies per route only.
- Do not deduplicate; two buses with identical values are separate rows (if both within the first 2).

## Worked example
now 12:00 (N=720). Route 80: due 11:55 +10 → 12:05; due 12:10 +0 → 12:10. Route 45: 12:00 cancelled (dropped); 11:58 +12 → 12:10. Route 19: 11:50 +5 → 11:55 gone; 13:45; 14:15 +4 → 14:19.
Sorted by time, tie 12:10 → route 45 before 80:
```csv
route,to,expected
80,Hospital,12:05
45,Ferry Terminal,12:10
80,Hospital,12:10
19,University,13:45
19,University,14:19
```
