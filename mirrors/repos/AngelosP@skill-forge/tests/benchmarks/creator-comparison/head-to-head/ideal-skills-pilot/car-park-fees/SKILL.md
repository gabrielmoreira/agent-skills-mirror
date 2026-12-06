---
name: car-park-fees
description: Works out what each car owes a car park (input.json with cars of {plate, in, out} as HH:MM times) and writes parking-charges.csv with each stay's minutes and charge. Use when asked to calculate parking fees or charges for stays in a car park or garage.
---

# Car park fees

Charge every car in `input.json`. Write exactly one file beside it, `parking-charges.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Minutes** = out − in. Convert each HH:MM to minutes since midnight (hours × 60 + minutes) and subtract.
2. **Free stays:** 15 minutes or less (15 itself included) costs **0**.
3. **Longer stays pay for all their minutes.** The free 15 minutes are *not* taken off.
4. **$3 for every started hour:** hours = minutes ÷ 60, and any remainder adds one more hour.
   - 16 → 1 hour → 3
   - 60 → 1 → 3
   - 61 → 2 → 6
   - 70 → 2 → 6
   - 120 → 2 → 6
   - 180 → 3 → 9
5. **Cap:** no stay pays more than **12**. Anything over 4 started hours pays 12.

## Output

`parking-charges.csv` has the header `plate,minutes,charge` and one row per car, in the same order as `input.json`. `charge` is whole dollars with no symbol and no decimals.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

For each car:

1. Write down its minutes.
2. If the minutes are 15 or less, the charge is 0.
3. Otherwise, count the started hours and multiply by 3.
4. If that is more than 12, use 12.

Double-check every subtraction that crosses an hour (e.g. 09:10 → 10:20 is 70 minutes).
