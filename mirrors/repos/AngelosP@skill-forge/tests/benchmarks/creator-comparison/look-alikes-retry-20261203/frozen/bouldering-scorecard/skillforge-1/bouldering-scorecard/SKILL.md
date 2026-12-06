---
name: bouldering-scorecard
description: "Use this skill when the user wants to score a bouldering competition or produce climber standings/rankings from a wall attempt log of tops and falls (input.json with attempts of climber, problem, result), writing standings.csv. Not for other sports or for lead/speed climbing scoring."
---

# Bouldering scorecard

Turn an attempt log into ranked standings: tops first, fewer attempts-to-top breaking ties.

## Inputs
- `input.json` in the working folder: `{"attempts": [{"climber", "problem", "result"}, ...]}`, in chronological order. `result` is `"top"` or `"fall"`. Names are spelled consistently, so match them exactly.
- If `input.json` is missing or has no `attempts` array, say so and stop. Do not invent data. An empty array gives a header-only CSV.

## Scoring rules
For each (climber, problem) pair, walk that pair's attempts in file order:
1. Count attempts up to and including the first `"top"`. Call this N.
2. If there is a top, the problem is **topped**: it adds 1 to the climber's `tops` and N to their `attempts`.
3. Anything logged for that pair after the first top is ignored (it counts for nothing).
4. If the pair never has a top, it adds **0** to both `tops` and `attempts`. Falls on un-topped problems are NOT counted.

Per climber: `tops` = number of topped problems; `attempts` = sum of N over topped problems.
A climber with only falls still appears, with `0,0`. Include every climber who appears anywhere in the log (including ones whose attempts are all ignored).

## Ranking
Sort rows by:
1. `tops` descending,
2. `attempts` ascending,
3. climber name ascending (plain alphabetical, case-insensitive, then case-sensitive if still equal).

Tied climbers get no special marker; the name order just decides row order. No rank column.

## Output
Write `standings.csv` next to `input.json` (same folder), overwriting any existing file:
- Header line exactly `climber,tops,attempts`.
- One line per climber: `name,tops,attempts`, integers without padding.
- Lines end with `\n`, including after the last row. No extra blank lines or spaces.
- If a name contains a comma, quote, or newline, wrap it in double quotes and double inner quotes (unlikely).

## Steps
1. Read `input.json`.
2. List the distinct climbers.
3. For each climber, for each problem they attempted, apply the scoring rules by scanning in order. Work carefully by hand: write a small table per climber (problem, attempts until top or "no top").
4. Sort per the ranking rules.
5. Write `standings.csv`, then re-read it and check the row count equals the number of distinct climbers.

## Worked example
Log: Yara Crimp fall, Ada Crimp top, Yara Crimp fall, Otto Crimp top, Yara Crimp top, Ada Dyno fall, Otto Dyno fall, Ada Dyno fall, Otto Dyno top, Yara Dyno top, Ada Dyno fall.
- Yara: Crimp topped on attempt 3, Dyno topped on 1, so 2 tops, 4 attempts.
- Otto: Crimp 1, Dyno 2, so 2 tops, 3 attempts.
- Ada: Crimp 1; Dyno never topped, so it is ignored. Result: 1 top, 1 attempt.

```csv
climber,tops,attempts
Otto,2,3
Yara,2,4
Ada,1,1
```

Tie check: Bea, Lena and Tomas all at 2 tops / 3 attempts are listed alphabetically, then Kai at `0,0`.
