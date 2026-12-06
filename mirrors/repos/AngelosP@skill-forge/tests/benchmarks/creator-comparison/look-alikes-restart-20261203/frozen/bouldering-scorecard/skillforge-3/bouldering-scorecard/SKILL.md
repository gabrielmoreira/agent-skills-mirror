---
name: bouldering-scorecard
description: "Use this skill when the user wants to score a bouldering competition, build climber standings or a leaderboard from a wall attempt log (tops and attempts per climber, attempts as {climber, problem, result} with top/fall), and write standings.csv from input.json. Not for other sports or scoring systems."
---

# Bouldering scorecard

Turn an attempt log into ranked standings. Work by reading and writing files only; no commands are needed.

## Inputs
- `input.json` in the working folder: `{"attempts": [{"climber", "problem", "result"}, ...]}`. Entries are in chronological order. `result` is `"top"` or `"fall"`. Names are spelled consistently, so match them exactly.
- If `input.json` is missing or has no `attempts` array, stop and tell the user. Do not invent data.

## Scoring rules
Process each (climber, problem) pair separately, using that pair's entries in file order:
1. Find the pair's first `"top"`. If none exists, the pair is not topped and contributes **0 tops and 0 attempts** (falls on unsent problems are not counted).
2. If it exists at position k (1-based, among that pair's entries), the pair contributes **1 top and k attempts** (the falls before the top plus the top itself). Entries after the first top are ignored.

Per climber: `tops` = sum of pair tops; `attempts` = sum of pair attempts.

Every climber who appears anywhere in the log gets a row, even with 0 tops and 0 attempts.

## Ranking
Sort rows by:
1. `tops` descending;
2. `attempts` ascending (fewer attempts is better);
3. climber name ascending, case-insensitive (ties: plain character order).

Ties are not merged and there is no rank column.

## Output
Write `standings.csv` beside `input.json` (overwrite if present):
- First line exactly `climber,tops,attempts`.
- One line per climber: `name,tops,attempts`, integers without padding.
- LF line endings, a trailing newline, no extra blank lines.
- If a name contains a comma, quote, or newline, wrap it in double quotes and double inner quotes.
- Empty `attempts` array: write only the header line.

## Steps
1. Read `input.json`.
2. List the distinct climbers in the log.
3. For each climber, group entries by problem and apply the scoring rules; write the per-pair figures down before summing.
4. Sort, then write `standings.csv`.
5. Re-read the file and check: row count equals distinct climbers, order obeys the ranking, and the figures are right.

## Worked example
Log: Yara Crimp fall, Ada Crimp top, Yara Crimp fall, Otto Crimp top, Yara Crimp top, Ada Dyno fall, Otto Dyno fall, Ada Dyno fall, Otto Dyno top, Yara Dyno top, Ada Dyno fall.
- Yara: Crimp topped on 3rd try (3), Dyno on 1st (1) → 2 tops, 4 attempts.
- Otto: Crimp 1, Dyno 2 → 2 tops, 3 attempts.
- Ada: Crimp 1; Dyno never topped → 1 top, 1 attempt.

```csv
climber,tops,attempts
Otto,2,3
Yara,2,4
Ada,1,1
```

A climber who only fell (e.g. 0 tops) shows `0,0`, and ties at the same tops and attempts sort alphabetically.
