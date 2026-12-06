---
name: cinema-showtimes
description: Build a multiplex cinema's one-day showtime listings from input.json (advertMinutes, cleanMinutes, films, shows). Computes each show's end time (rounded up to 5 minutes), removes shows that clash with the cleaning gap on the same screen, and writes listings.csv and clashes.json beside input.json. Use whenever a task mentions cinema/screen showtimes, listings, cleaning gaps, show clashes, or input.json with films and shows.
---

# Cinema showtimes

You cannot run code, so do all arithmetic by hand, carefully, and write the two output files with the file-writing tool. Work in **minutes since midnight** throughout; convert back to HH:MM only when writing.

## Step 1: Read input.json
Note `advertMinutes` (A), `cleanMinutes` (C), the `films` table (title -> minutes), and every show `{screen, title, start}`. Look up each show's film by exact title.

## Step 2: Compute each show's start and end (in minutes)
- start_min = hours*60 + minutes of `start`.
- raw_end = start_min + A + film minutes.
- end_min = raw_end rounded UP to the next multiple of 5 (if raw_end % 5 == 0 keep it; otherwise add 5 - raw_end % 5).
- Do this per show and write the numbers down in a working table (screen, title, start_min, end_min). Double-check each addition; slips here are the most common error.
- Convert back: HH = floor(min/60), MM = min mod 60, both zero-padded to 2 digits. Shows never cross midnight, so no wraparound.

Example: A=20, film 103, start 18:00 = 1080. raw_end = 1080+123 = 1203 (20:03) -> end 1205 = 20:05.

## Step 3: Check clashes screen by screen
Group shows by screen number. Within each screen sort by start_min ascending (compare as numbers). Then walk through in order, keeping `lastEnd` = end_min of the most recent show that STAYED on the listing:
1. The first (earliest) show on the screen stays; set lastEnd to its end_min.
2. For each later show: if start_min - lastEnd < C, it clashes: put it in the clash list and do NOT change lastEnd. Otherwise (start_min - lastEnd >= C, exactly C is fine) it stays and lastEnd = its end_min.

Key point: a clashing show is never used as the reference for later shows; always compare with the last kept show. A show can also clash if it starts before lastEnd (negative gap) — same rule. Screens are independent of each other.

## Step 4: Order
Sort kept shows, and separately clashing shows, by start_min ascending, ties by screen number ascending **as numbers** (9 before 12, not as text). Ordering is across all screens, not grouped by screen.

## Step 5: Write listings.csv (beside input.json)
Header line exactly `start,end,screen,title`, then one row per kept show: `HH:MM,HH:MM,screen,title`. If a title contains a comma, double quote, or newline, wrap it in double quotes and double any inner quotes; otherwise write it plain. End the file with a newline. If no shows are kept, write just the header.

## Step 6: Write clashes.json (beside input.json)
A JSON array of `{"screen": <number>, "title": "<title>", "start": "HH:MM"}` for each clashing show, in the Step 4 order. `screen` is a JSON number (as in input), `start` is the original start string. Write `[]` if none. Escape JSON properly in titles.

## Final check
- Kept + clashing rows = number of input shows.
- Every screen's earliest show is in listings.csv.
- For each kept show, gap to the previous kept show on its screen is >= C; for each clashing show, recheck its gap against the last kept show before it is < C.
- Times are zero-padded (e.g. 09:05), end times are multiples of 5.
