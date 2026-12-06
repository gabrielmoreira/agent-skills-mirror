---
name: cinema-showtimes
description: Build a multiplex cinema's one-day showtime listings from input.json (advertMinutes, cleanMinutes, films, shows). Computes show end times rounded up to 5 minutes, removes shows that clash with the cleaning gap on the same screen, and writes listings.csv and clashes.json beside input.json. Use whenever the task involves cinema or screen schedules, show end times, cleaning-gap clashes, or listings.csv / clashes.json, even if the skill isn't named.
---

# Cinema showtimes

You cannot run code, so do the arithmetic by hand, carefully, and write the two output files with the file-writing tool. Work in **minutes since midnight** throughout and convert back to HH:MM only when writing output. This avoids mistakes at hour boundaries.

## Steps

1. **Read input.json** (in the working folder). Note `advertMinutes`, `cleanMinutes`, `films` (title → minutes), `shows`.

2. **Convert and compute each show.** For every show:
   - `startMin` = hours×60 + minutes of `start`. (18:00 → 1080; 09:05 → 545.)
   - `film` = the running time of the film whose title exactly equals the show's title.
   - `raw` = `startMin + advertMinutes + film`.
   - `endMin` = `raw` rounded **up** to a multiple of 5. If `raw` is already a multiple of 5, keep it. Otherwise add `5 - (raw mod 5)`. (1203 → 1205; 1205 stays; 1206 → 1210.)
   - Write the per-show table out in your reasoning/scratch notes: screen, title, startMin, endMin. Double-check each addition; one slip corrupts later clash checks.

3. **Group by screen** (compare screens as numbers, not text). Within each screen, sort shows by `startMin` ascending. Input order is arbitrary, so never rely on it.

4. **Clash check, per screen, earliest to latest.** Keep a variable `lastEnd` = end of the most recent show that **stayed on** the listing.
   - The earliest show on the screen always stays; set `lastEnd` to its end.
   - For each later show: if `startMin - lastEnd < cleanMinutes`, it **clashes**: remove it and do NOT update `lastEnd`. (This includes shows that start before `lastEnd`, i.e. overlap; the difference is then negative, which is also less than cleanMinutes.)
   - Otherwise (`startMin - lastEnd >= cleanMinutes`, exactly equal is fine) it stays; set `lastEnd` to its end.
   - Crucial: a clashing show never becomes the reference. The next show is compared against the last kept show's end. Example (clean 15): kept ends 20:05; shows start 20:15 (clash), 20:20 (stays, 20:20−20:05 = 15), not compared against the 20:15 show's end.

5. **Order the results.** Sort kept shows, and separately clashing shows, by `startMin` ascending, ties broken by screen number ascending as a number (screen 9 before 12). Screens are never tied with themselves since a screen has no duplicate starts.

6. **Write listings.csv** beside input.json:
   - First line exactly: `start,end,screen,title`
   - One row per kept show: `HH:MM,HH:MM,screen,title`, in the order from step 5.
   - HH:MM is zero-padded 24-hour (`09:05`, not `9:05`). hours = floor(min/60), minutes = min mod 60.
   - Screen is written as a plain integer.
   - If a title contains a comma, double quote, or newline, wrap it in double quotes and double any inner quotes. Otherwise write it bare, with no added spaces.
   - Use `\n` line endings with a trailing newline. If no shows remain, the file is just the header.

7. **Write clashes.json** beside input.json: a JSON array of `{"screen": <number>, "title": "<title>", "start": "HH:MM"}` objects for the clashing shows, ordered as in step 5. `screen` is a JSON number, `start` is the original string. Escape quotes/backslashes in titles. If nothing clashes, write exactly `[]`.

## Final verification (do this before finishing)

- Kept rows + clash entries = number of shows in input.
- Every screen's earliest show is in listings.csv.
- For each screen, walk the kept shows in order: every start minus the previous kept end is >= cleanMinutes.
- Every end time is a multiple of 5 and was rounded up, never down.
- Sort order checked numerically for screens (9 before 12) and chronologically for times (`09:30` before `10:00`).
- Both files are in the same folder as input.json.

Mention briefly to the user how many shows were listed and how many clashed.
