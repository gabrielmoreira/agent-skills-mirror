---
name: bouldering-scorecard
description: Score a bouldering competition from an attempt log. Use whenever a task gives input.json with an "attempts" array of {climber, problem, result} (result "top" or "fall") and asks for standings.csv, a leaderboard, ranking or scorecard of climbers by tops and attempts. Works by hand, no code execution needed.
---

# Bouldering scorecard

Read `input.json` in the working folder and write `standings.csv` beside it.

## Scoring rules

These rules were derived from worked examples and reproduce all of them exactly.

For each climber, look at each problem separately, in log order:

1. A problem counts only if the climber **topped** it at least once. Find their first `top` on that problem.
2. For a topped problem, the attempts are that climber's entries on that problem **up to and including the first top**. That is the number of falls before the first top, plus 1.
3. Ignore everything after the first top on that problem (repeat tops and later falls). Those aren't counted as tops or attempts.
4. Ignore every attempt on a problem the climber never topped. Their falls cost nothing.

Per climber:
- `tops` = number of distinct problems with a top.
- `attempts` = the sum of the attempts from rule 2 over those topped problems.

A climber with no tops gets `0,0`, however many times they fell. Every climber who appears anywhere in the log gets a row.

## Procedure

1. Read `input.json`. List the distinct climber names (names are spelled consistently, so match them exactly).
2. For each climber, collect their entries in order and group them by problem. Work through one climber at a time and write out a small tally, for example: `Lena: Roof(top)=1; Arete(fall, top)=2 -> tops 2, attempts 3`. Counting by hand is error-prone, so check each problem's entries again.
3. Sort the rows:
   - `tops` descending,
   - then `attempts` ascending (fewer is better),
   - then climber name alphabetically (A to Z).
4. Write `standings.csv`:
   - The header is exactly `climber,tops,attempts`.
   - One row per climber, in the form `name,tops,attempts`.
   - No spaces, no quotes, no rank column, no extra blank lines. End with a single newline.

## Check against this example

Log: Kai falls on Slab and Roof. Lena tops Roof twice, falls then tops Arete. Result rows: `Lena,2,3` (the 2nd Roof top is ignored) and `Kai,0,0`. Kai's falls are ignored because he topped nothing, and he is still listed, last.
