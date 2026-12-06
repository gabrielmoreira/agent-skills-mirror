---
name: cinema-showtimes
description: "Use this skill when the user wants one day's showtime listings built for a multiplex cinema: working out show end times from adverts plus film running time, dropping shows that clash with the cleaning gap on the same screen, and producing a sorted listings.csv and a clashes.json from input.json."
---

# Cinema showtimes

Build a day's listing from `input.json`. Do all arithmetic by hand, carefully; no commands can be run.

## When to use
Use for input with `advertMinutes`, `cleanMinutes`, `films` ({title, minutes}) and `shows` ({screen, title, start}). Do not use for ticketing, booking, or multi-day schedules.

## Inputs
Read `input.json` in the working folder. `start` is `HH:MM`, 24-hour, multiple of 5. Every show's title is in `films`. If a title is missing from `films`, or the file is absent, stop and report it; do not guess.

## Steps
1. Convert each start to minutes: `S = 60*HH + MM`.
2. Compute raw end: `R = S + advertMinutes + filmMinutes`.
3. Round up to a multiple of 5: `E = ceil(R / 5) * 5`, i.e. `E = R + ((5 - R mod 5) mod 5)`. If R is already a multiple of 5, E = R. (Zero minutes is fine: E = S.) Shows never cross midnight, so E < 1440.
4. Group shows by screen (compare screen as a number). Within each screen sort by start ascending.
5. Walk each screen in order, keeping `lastEnd` = end of the last show that stayed on:
   - First show on the screen: keep it, `lastEnd = E`.
   - Otherwise, if `S - lastEnd < cleanMinutes` it clashes: remove it, and do NOT update `lastEnd`.
   - Else (`S - lastEnd >= cleanMinutes`, equality is fine) keep it, `lastEnd = E`.
   A negative gap (overlap) clashes too (unless cleanMinutes is 0 and the gap is also 0 or more; with cleanMinutes 0, a negative gap still clashes since gap < 0).
6. Sort kept shows by start ascending, ties by screen ascending as a number (9 before 12). Sort clashes the same way.
7. Format times as `HH:MM`, zero-padded: `HH = floor(m/60)`, `MM = m mod 60`.

## Outputs (beside input.json)
- `listings.csv`: first line `start,end,screen,title`, then one row per kept show, e.g. `18:00,20:05,4,Title`. Use a newline after each line. If a title contains a comma, quote, or newline, wrap it in double quotes and double any inner quotes.
- `clashes.json`: JSON array of `{"screen": 4, "title": "...", "start": "20:15"}` objects (screen as a number, start as `HH:MM`), or `[]` if none.

Write both files even if one is empty (listings.csv then has only the header).

## Worked example
advertMinutes 20, cleanMinutes 15; film A is 103 min. Screen 4: A at 18:00 -> 1080+123 = 1203 -> rounds to 1205 = 20:05. Next show at 20:15: gap 10 < 15, clashes, removed. Next at 20:20 would be fine (gap 15). A show after the clash is compared with 20:05, not with the clashed show's end.

## Checks before finishing
- Count rows: kept + clashes = number of shows.
- Re-verify each rounding and each gap near the threshold.
- Confirm sort order and that screen ordering is numeric.
