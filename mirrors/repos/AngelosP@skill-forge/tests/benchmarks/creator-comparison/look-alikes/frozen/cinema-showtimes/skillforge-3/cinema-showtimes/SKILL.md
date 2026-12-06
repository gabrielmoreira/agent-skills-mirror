---
name: cinema-showtimes
description: "Use this skill when the user wants one day's showtime listings built for a multiplex cinema: working out show end times from adverts plus film running time, dropping shows that clash with cleaning time on the same screen, and producing a sorted listings.csv and clashes.json from input.json. Not for booking tickets or non-cinema timetables."
---

# Cinema showtimes

## Inputs
Read `input.json` in the working folder:
- `advertMinutes`, `cleanMinutes`: whole minutes.
- `films`: `[{title, minutes}]`.
- `shows`: `[{screen, title, start}]`, unordered. `start` is `HH:MM` (24h, multiple of 5). Titles all exist in `films`; no screen repeats a start; every show ends the same day.

If a title is somehow missing from `films`, skip nothing silently: treat the show as unresolvable, mention it in your reply, and leave it out of both outputs.

## Steps
1. Convert each start to minutes: `s = 60*HH + MM`.
2. Compute the end for each show: `raw = s + advertMinutes + film.minutes`; `e = ceil(raw / 5) * 5` (i.e. if `raw mod 5 = 0`, `e = raw`; else `e = raw + (5 - raw mod 5)`). Zero values work normally in this formula.
3. Group shows by screen (numeric compare). Within each screen sort by `s` ascending.
4. Walk each screen in order, keeping `lastEnd` = end of the most recent show that stayed on:
   - First show: stays; `lastEnd = e`.
   - Later show: if `s - lastEnd < cleanMinutes` it clashes (removed; `lastEnd` unchanged). Otherwise (`s - lastEnd >= cleanMinutes`) it stays and `lastEnd = e`.
   - Note: a show starting before `lastEnd` gives a negative difference, which is a clash (unless cleanMinutes is 0 and difference is... negative is still `< 0`, so a clash).
5. Sort kept shows and clashing shows separately by `s` ascending, then `screen` as a number ascending (9 before 12; never compare as text).
6. Write outputs beside `input.json`.

## Outputs
`listings.csv`: header line `start,end,screen,title`, then one row per kept show: `HH:MM,HH:MM,screen,title`. Format times as zero-padded `HH:MM` (`HH = floor(e/60)`, `MM = e mod 60`). If a title contains a comma, quote, or newline, wrap it in double quotes and double inner quotes. Use `\n` line endings; no blank lines beyond the final newline.

`clashes.json`: JSON array of `{"screen": <number>, "title": "...", "start": "HH:MM"}` for each clashing show, same ordering. Write `[]` if none. `screen` stays a number as in the input; `start` is the original string.

## Worked example
advertMinutes 20, cleanMinutes 15. Film A is 103 minutes. Screen 4 shows A at 18:00 and A at 20:15 and A at 20:20.
- 18:00: raw = 1080+123 = 1203 -> end 1205 = 20:05. Stays.
- 20:15: 1215 - 1205 = 10 < 15 -> clash. lastEnd stays 1205.
- 20:20: 1220 - 1205 = 15 >= 15 -> stays; its end is computed the same way.

Row: `18:00,20:05,4,A`. Clash: `{"screen":4,"title":"A","start":"20:15"}`.

## Checks before finishing
- Every input show appears in exactly one of the two files.
- Each screen's kept shows are at least cleanMinutes apart (end to next start).
- Row order is by start, then numeric screen.

## Limits
No commands are needed or assumed; do all arithmetic by hand carefully, working screen by screen.
