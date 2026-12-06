---
name: bouldering-scorecard
description: "Use this skill when the user wants to score a bouldering competition, rank climbers, or build standings from a wall attempt log of tops and falls (e.g. input.json with attempts of climber, problem, result), producing a standings CSV of tops and attempts-to-top."
---

# Bouldering scorecard

Turn an attempt log into `standings.csv` ranked by tops, then fewest attempts.

## When to use
- Input is a chronological list of `{climber, problem, result}` with result `"top"` or `"fall"`.
- Not for other scoring systems (zones, points per problem) or other sports.

## Inputs
- `input.json` in the working folder: `{"attempts": [ ... ]}`, in the order they happened. Names are always spelled consistently; compare them exactly (case-sensitive).

## Rules (per climber, per problem)
Process the log in order, tracking for each (climber, problem) pair a count `n` of attempts so far and a flag `topped`.
1. If `topped` is already true, ignore the entry entirely (later attempts and repeat tops do not count).
2. Otherwise `n = n + 1`.
3. If result is `"top"`, set `topped = true`; this problem now contributes 1 top and `n` attempts.
4. A problem never topped contributes 0 tops and 0 attempts (falls on it are discarded).

Per climber:
- `tops` = number of topped problems.
- `attempts` = sum of `n` over topped problems only.

## Steps
1. Read `input.json`.
2. Collect every distinct climber appearing in any attempt (even if they never topped). They all get a row, with 0,0 if nothing topped.
3. Apply the rules above.
4. Sort by: `tops` descending, then `attempts` ascending, then `climber` name ascending (plain character order) as the final tie-break.
5. Write `standings.csv` next to `input.json`.

## Output format
- Header exactly: `climber,tops,attempts`
- One row per climber, `name,tops,attempts`, integers, no quotes or spaces, LF line endings, trailing newline.
- If `attempts` is empty or missing, write only the header.
- If a name contains a comma or quote, wrap it in double quotes and double inner quotes (CSV standard).
- An unknown `result` value: treat as `"fall"` and mention it in your reply.

## Worked example
Log: Yara Crimp fall, Ada Crimp top, Yara Crimp fall, Otto Crimp top, Yara Crimp top, Ada Dyno fall, Otto Dyno fall, Ada Dyno fall, Otto Dyno top, Yara Dyno top, Ada Dyno fall.
- Yara: Crimp 3 attempts topped, Dyno 1 topped, so 2 tops, 4 attempts.
- Otto: Crimp 1, Dyno 2, so 2 tops, 3 attempts.
- Ada: Crimp 1 topped; Dyno never topped (discarded), so 1 top, 1 attempt.

```csv
climber,tops,attempts
Otto,2,3
Yara,2,4
Ada,1,1
```

Before finishing, re-check by hand that each climber's totals match the rules, and that climbers with no tops appear last, alphabetically.
