---
name: stop-departure-board
description: "Use this skill when the user wants a bus stop display or departure board built from a timetable with live delays: the next buses due, expected times after lateness, cancelled buses dropped. Typical input is input.json with now and departures (route, to, due, lateMin), and output is board.csv. Not for route planning or timetable authoring."
---

# Stop departure board

Turn `input.json` (current time plus timetabled departures with lateness) into `board.csv`, the list of upcoming buses the stop screen shows. No code execution is needed: work the rules by hand.

## Input

`input.json` in the working folder:
`{"now":"HH:MM","departures":[{"route","to","due":"HH:MM","lateMin":int|null}]}`
- Times are 24-hour, same day.
- `lateMin` is 0 when on time, `null` when cancelled.
- Each route always has the same destination.

If the file is missing or malformed, say so; do not invent data. An empty `departures` array gives a header-only CSV.

## Steps

1. Convert times to minutes: `m = 60*HH + MM`. Let `N` = minutes of `now`.
2. Drop every departure whose `lateMin` is `null` (cancelled), whatever its time.
3. For the rest compute `E = m(due) + lateMin` (minutes). `lateMin` is 0 or positive; treat a negative value the same way by plain addition.
4. Drop departures with `E < N` (already gone). `E == N` is kept (leaving now).
5. Per route, sort the survivors by `E` ascending and keep only the first 2. Excess later buses of that route are dropped, never carried over to other routes.
6. Merge all kept rows and sort by `E` ascending. Break ties by route number ascending (compare numerically when both are integers, otherwise as text), then by input order.
7. Write `board.csv` beside `input.json`.

## Output format

- Header exactly `route,to,expected`, then one row per kept departure: `route,to,expected`.
- `expected` is `E` as zero-padded `HH:MM`: `HH = floor(E/60) mod 24`, `MM = E mod 60`. Example: 17:55 plus 5 gives 18:00 (not 17:60).
- LF line endings, trailing newline, no spaces around commas. If a destination contains a comma or quote, wrap it in double quotes and double inner quotes.
- Keep route and destination text exactly as in the input (route as written, e.g. `07` stays `07`).
- Overwrite any existing `board.csv`.

## Worked example

now 12:00 (N=720). Route 80: 11:55+10=12:05 kept, 12:10+0=12:10 kept. Route 45: 12:00 cancelled dropped; 11:58+12=12:10 kept. Route 19: 11:50+5=11:55 is before now, dropped; 13:45 and 14:15+4=14:19 kept.
Sorted by E, with the 12:10 tie broken by route 45 before 80:

```csv
route,to,expected
80,Hospital,12:05
45,Ferry Terminal,12:10
80,Hospital,12:10
19,University,13:45
19,University,14:19
```

## Checks before finishing

- No cancelled bus appears; no row has expected earlier than now.
- No route appears more than twice.
- Rows are in non-decreasing expected time.
- Minute arithmetic carried over hours correctly.
