---
name: bin-rota-plan
description: Plans a street's weekly bin rota (input.json with households, startWith and weeks of {week, double, away}), passing over households that are away, and writes bin-rota.csv and bin-turns.json. Use when asked to draw up who takes the bins out each week on a turn-taking rota.
---

# Bin rota plan

Plan the rota from `input.json`. Write exactly two files beside it, `bin-rota.csv` and `bin-turns.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. Turns go down the `households` list and wrap round from the end back to the start. Keep a **pointer** to the household whose turn comes up next; it starts at `startWith`. If `startWith` is away in the opening week, it is passed over like anyone else.
2. Each week, take households from the pointer onward, one at a time:
   - a household listed in that week's `away` is **passed over** (the pointer moves past it);
   - a household at home takes the turn (the pointer moves past it);
   - stop when the week is covered: **one** household on a normal week, **two** on a `double` week.
3. **No make-up turn.** A passed-over household gets nothing back. Next week simply carries on from the pointer, i.e. the household after the last one looked at. The passed-over household waits until the rota comes round to it again.
4. Count every turn taken per household.

## Output

`bin-rota.csv`: header `week,households`, one row per week in the same sequence as `weeks`. On a double week, write the two households joined by `+` with no spaces, **in the sequence the rota reached them** (after a wrap, the household from the end of the list comes before the one from the start). Never sort the pair by name.

`bin-turns.json`: an object with one key per household, in the same sequence as `households`, whose value is that household's number of turns. Households with no turns are included with `0`.

## Worked example

Households Okafor, Brennan, Szabo, Liu; start with Brennan. Week 10: Brennan. Week 11: Szabo away, passed over → Liu. Week 12 (double): Okafor+Brennan. Week 13: Szabo (no make-up earlier; the rota has simply come round).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Write the households list once, and for each week note where the pointer starts, who is passed over, who takes the turn and where the pointer ends.
2. Count the turns per household as you go.
3. Write both files.
