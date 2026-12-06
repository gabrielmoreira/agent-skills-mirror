---
name: road-race-results
description: Produces the results of a road race with wave starts (input.json with waves and runners of bib, name, wave and finish time or null) into race-results.csv with place, bib, name and minutes. Use when asked to work out race results, net running times or places for a wave-start race.
---

# Road race results

Process every runner in `input.json`. Write exactly one file beside it: `race-results.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **minutes** = finish - the start of **the runner's own wave**, in whole minutes. Not from the earliest wave.
2. **Order** finishers by minutes, fewest first. Not by finish clock time.
3. **Places are shared on equal minutes and the next place skips:** 1, 1, 1, 4, 4, 6. Never 1, 1, 1, 2.
4. Runners with equal minutes are listed by **bib, compared as numbers** (64 before 105). Not input order, not name.
5. Runners with `finish: null` come **after** all finishers, with place `DNF` and an empty minutes cell, in bib order. They are not left out.

## Output

`race-results.csv` with header `place,bib,name,minutes`.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Look up each runner's wave start and subtract it from the finish (hours x 60 + minutes).
2. Order the finishers, then give places: a runner's place is 1 + the number of runners with strictly fewer minutes.
3. Add the DNF rows by bib and write the file.
