---
name: cinema-showtimes
description: "Use this skill when a user wants one day's showtime listings built for a multiplex cinema: working out show end times from adverts plus film running time, removing shows that clash with screen cleaning time, and producing a sorted listings file and a list of dropped shows."
---

# Cinema showtimes

## When to use
Use for turning screens, films and show start times into a daily listing with end times and cleaning-clash removal. Do not use for ticketing, pricing, or multi-day scheduling.

## Inputs
Read `input.json` in the working folder:
- `advertMinutes`, `cleanMinutes`: whole minutes (0 allowed).
- `films`: `[{title, minutes}]`.
- `shows`: `[{screen, title, start}]`, unordered. `start` is `HH:MM`, 24-hour. `screen` is a number.

If a show's title is not in `films`, or a field is missing, do not guess: report it in your reply and skip nothing silently. (The input is promised to be valid.) Match titles exactly.

## Steps
1. Convert each start to minutes: `s = 60*HH + MM`.
2. Compute end for each show: `raw = s + advertMinutes + filmMinutes`; `e = ceil(raw / 5) * 5`, i.e. `e = raw + ((5 - raw mod 5) mod 5)`. A multiple of 5 is unchanged. Shows end the same day, so no wrap-around.
3. Group shows by screen (compare screen as a number). Sort each group by `s` ascending.
4. Walk each group, keeping `lastEnd` (end of the previous show that stayed on):
   - First show: keep; `lastEnd = e`.
   - Later show: if `s - lastEnd < cleanMinutes`, it clashes: remove it and leave `lastEnd` unchanged. Otherwise keep it and set `lastEnd = e`.
   - `s - lastEnd == cleanMinutes` is fine. A negative gap (overlap) always clashes. With cleanMinutes 0, clash only if the gap is negative.
5. Sort all kept shows by `s` ascending, then screen number ascending **numerically** (9 before 12). Sort clashing shows the same way.
6. Write outputs beside `input.json`.

## Outputs
`listings.csv`: header `start,end,screen,title`, one row per kept show, times as zero-padded `HH:MM` (`HH = floor(m/60)`, `MM = m mod 60`). Quote a title with double quotes (doubling inner quotes) if it contains a comma or quote. Lines end with newline. If nothing is kept, write only the header.

`clashes.json`: JSON array of `{"screen": <number>, "title": "...", "start": "HH:MM"}` for removed shows, in the same order; `[]` if none. Keep screen as a number and start as given in the input.

## Worked example
advert 20, clean 15; film A 103 min. Screen 4: A at 18:00 → raw 18:00+123 = 20:03 → end 20:05. Next show at 20:15: gap 10 < 15, clashes, removed. Next at 20:20: gap 15 vs 20:05 (not the clashed show's end) → kept.
Row: `18:00,20:05,4,A`. Clash entry: `{"screen":4,"title":"B","start":"20:15"}`.

## Checks before finishing
- Every input show appears in exactly one of the two outputs.
- Ends are multiples of 5 and use ceil, not round.
- Each screen's first show is kept.
- Do the arithmetic carefully by hand, re-verifying each end time and gap.
