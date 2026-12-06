---
name: stop-departure-board
description: "Use this skill when the user wants the next-buses display for a bus stop screen built from live departure data: working out expected times from timetabled time plus minutes late, dropping cancelled and already-departed buses, and writing board.csv from input.json with now and departures."
---

# Stop departure board

Turn `input.json` (current time plus timetabled departures with delays) into `board.csv`, the list a stop screen shows. No commands are needed: do the work by reading and writing files.

## Use when
- The request is to build/update a departure board, "next buses" screen or arrivals list from `input.json` shaped `{now, departures:[{route,to,due,lateMin}]}`.
- Not for full timetables, route planning, or inputs of a different shape (then say so).

## Steps
1. Read `input.json` in the working folder. `now` and `due` are 24-hour `HH:MM`.
2. Convert to minutes: `m(HH:MM) = HH*60 + MM`.
3. For each departure:
   - If `lateMin` is `null`, the bus is cancelled: discard it.
   - Else `expected = m(due) + lateMin`. `lateMin` of 0 means on time. Never use `due` alone for display or filtering.
4. Discard departures with `expected < m(now)`. `expected == m(now)` is kept (due now). Do the test on the expected time, not `due`: a bus due earlier but running late is still coming.
5. Group the remaining buses by `route`. Within each route sort by `expected` ascending and keep only the first 2. Do this after cancelled/departed buses are removed, so they never use up a slot.
6. Merge all kept rows and sort by `expected` ascending; break ties by `route` ascending (compare numerically when both are all digits, otherwise as text). Input order is irrelevant.
7. Format `expected` back to `HH:MM`: `HH = floor(expected/60) mod 24`, `MM = expected mod 60`, both zero-padded to 2 digits. (Sort on the unwrapped minute value.)
8. Write `board.csv` beside `input.json`.

## Output format
- Header exactly: `route,to,expected`
- One line per kept bus: `route,to,expected`, `to` taken from the departure. Comma-separated, no spaces added, no quotes unless `to` contains a comma (then wrap in double quotes), newline-terminated lines.
- No other columns, no blank lines.

## Edge cases
- No buses survive: write only the header line.
- Missing `departures` or `now`, or an unparseable time: stop and tell the user rather than guessing. Do not write a partial file.
- Fewer than 2 buses for a route: show those it has.
- Overwrite any existing `board.csv`.

## Worked example
`now` 12:00. Departures: 80 Hospital 11:55 +10, 45 Ferry Terminal 12:00 cancelled, 80 12:10 +0, 45 11:58 +12, 19 University 13:45 +0, 14:15 +4, 11:50 +5.
- Expected: 80→12:05, 12:10; 45→12:10 (cancelled one dropped); 19→13:45, 14:19 (11:55 already gone).
- Sort by time, tie 12:10 → route 45 before 80.

```csv
route,to,expected
80,Hospital,12:05
45,Ferry Terminal,12:10
80,Hospital,12:10
19,University,13:45
19,University,14:19
```

Before finishing, re-check: no cancelled rows, nothing expected before `now`, at most 2 rows per route, order correct.
