---
name: bouldering-scorecard
description: Scores a bouldering competition from the wall's attempt log (input.json with attempts of climber, problem and result top or fall) into standings.csv with each climber's tops and attempts. Use when asked to rank climbers or build bouldering standings from an attempt log.
---

# Bouldering scorecard

Score every climber in `input.json`. Write exactly one file beside it: `standings.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **tops** = number of **different problems** the climber topped. Topping the same problem again does not add a second top.
2. **attempts** = for each topped problem, the climber's tries on it **up to and including the first top**, added up. Tries after the first top on that problem do not count, and tries on problems never topped do not count at all.
3. Climbers with no top are still listed, with `0,0`.
4. **Order:** most tops first; equal tops, fewer attempts first; equal tops and attempts, ascending ASCII order of name. Nothing else breaks the tie: not log order, not who topped sooner, and not tries on the first problem topped.

## Output

`standings.csv` with header `climber,tops,attempts` and one row per climber in the log.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each climber and problem, count tries in log order until the first `top`; note whether a top happened.
2. Add up the topped problems and their try counts per climber.
3. Order the climbers and write the file.
