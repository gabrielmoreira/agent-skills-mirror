---
name: cinema-showtimes
description: Builds a day's cinema showtime listings (input.json with advertMinutes, cleanMinutes, films and shows) into listings.csv with each show's start and end, and clashes.json with the shows dropped for lack of cleaning time. Use when asked to produce cinema showtimes, end times or screen clashes.
---

# Cinema showtimes

Process every show in `input.json`. Write exactly two files beside it: `listings.csv` and `clashes.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **End time** = start + `advertMinutes` + the film's minutes, then **rounded up** to the next multiple of 5 minutes. A time already on a multiple of 5 stays as it is (20:05 stays 20:05; 20:03 becomes 20:05; 20:06 becomes 20:10). Never round to the nearest, and never bump an exact multiple.
2. **Clashes,** screen by screen, from earliest start to latest:
   - the screen's earliest show is always kept;
   - a later show clashes when its start is **less than** `cleanMinutes` after the end of the previous **kept** show on that screen. Exactly `cleanMinutes` after is fine;
   - a clashing show is removed, and the next show is checked against the last kept show, never against the removed one.
3. **Order** (both files): by start time, then by screen number compared as numbers (9 before 12).

## Output

- `listings.csv`: header `start,end,screen,title`, one row per kept show, times as HH:MM.
- `clashes.json`: a JSON array of `{screen, title, start}` for each removed show, same order, or `[]`.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Convert each start to minutes after midnight, add the adverts and runtime, and round up to a multiple of 5.
2. Group shows by screen, sort each group by start, and walk it keeping a "last kept end".
3. Merge kept shows and clashes back into start-then-screen order and write both files.
