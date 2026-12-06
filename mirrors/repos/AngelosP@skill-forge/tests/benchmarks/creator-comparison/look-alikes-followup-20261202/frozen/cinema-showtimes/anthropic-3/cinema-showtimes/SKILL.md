---
name: cinema-showtimes
description: Build a multiplex cinema's daily showtime listings from input.json (advertMinutes, cleanMinutes, films, shows). Produces listings.csv (start,end,screen,title) and clashes.json by computing show end times and removing shows that clash with the cleaning gap. Use whenever the task mentions cinema/screen showtimes, listings.csv, clashes.json, cleaning gaps between shows, or advert/trailer time, even if not named explicitly.
---

# Cinema showtimes

You cannot run code, so do the arithmetic by hand, carefully, and write the two output files with the Write tool. Work in **minutes since midnight** throughout; convert to HH:MM only when writing output.

## Steps

1. **Read** `input.json` from the working folder (Read tool). Note `advertMinutes` (A), `cleanMinutes` (C), the `films` list, and all `shows`.

2. **Compute each show's numbers.** Look up the film's `minutes` (M) by exact title match.
   - startMin = HH*60 + MM
   - rawEnd = startMin + A + M
   - endMin = rawEnd rounded UP to a multiple of 5: if rawEnd mod 5 = 0 keep it, else add (5 − rawEnd mod 5).
   - Do this for every show, including ones that will clash (clashing shows are never used as a reference, but their own values are not needed in output).
   - Check example: A=20, M=103, start 18:00 = 1080 → rawEnd 1203 (20:03) → endMin 1205 = 20:05.

3. **Group shows by screen number** (compare screens as numbers, not text). Within each screen, sort by startMin ascending. Write out a small table per screen as you go, so you can verify it.

4. **Clash check per screen**, in start order:
   - The first (earliest) show stays on. Set `lastEnd` = its endMin.
   - For each later show: if startMin − lastEnd < C, it **clashes** → remove it from the listing, add it to the clash list, and do NOT change `lastEnd`.
   - Otherwise (startMin − lastEnd ≥ C, so exactly C is fine) it stays on, and `lastEnd` = its endMin.
   - Key point: the reference is always the last show that *stayed*, never a clashing one. So a chain of several shows can clash in a row against the same end time.
   - Use the show's own start vs. the kept show's rounded end (not the raw end).

5. **Write `listings.csv`** beside input.json:
   - First line exactly: `start,end,screen,title`
   - One row per kept show: `HH:MM,HH:MM,screen,title`, zero-padded 24-hour times (e.g. `09:05`). Convert endMin: hours = endMin div 60, minutes = endMin mod 60 (an end never passes midnight per the task).
   - Sort all kept shows across all screens by startMin ascending, ties by screen number ascending numerically (9 before 12).
   - If a title contains a comma, double quote, or newline, wrap it in double quotes and double any inner quotes; otherwise write it plain. Keep titles character-for-character as in the input.
   - Use a trailing newline after the last row. If nothing is kept (impossible when there are shows, but possible with none), write just the header.

6. **Write `clashes.json`** beside input.json: a JSON array of `{"screen": <number>, "title": "<title>", "start": "HH:MM"}` for each clashing show, sorted the same way (start, then screen numeric). `screen` stays a JSON number as in the input. Use `[]` if none. The start is the original string from the input.

7. **Verify before finishing** (re-read your work):
   - Kept + clashing counts equal the number of input shows.
   - For every screen, consecutive kept shows have start − previous end ≥ C.
   - Each clashed show really is < C after the last kept show's end before it.
   - Rows are in the right order and every end is a multiple of 5.

## Edge cases
- Shows are unordered in the input; always sort per screen before checking.
- Screens may be non-contiguous or have a single show; a single show never clashes.
- C = 0 means nothing can clash (start ≥ end always holds since ends are after starts).
- Two shows on different screens at the same start are both fine; just order by screen.
- Same film can appear on many screens and times; look up by title each time.
