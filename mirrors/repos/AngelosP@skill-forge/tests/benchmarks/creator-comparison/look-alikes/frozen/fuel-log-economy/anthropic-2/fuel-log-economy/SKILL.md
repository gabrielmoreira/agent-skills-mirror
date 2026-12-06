---
name: fuel-log-economy
description: Turn a van/vehicle fuel logbook (input.json with a "fills" array of {date, odometer, litres, full}) into fuel-economy.csv with one row per brim-full-to-brim-full interval. Use whenever the user mentions a fuel log, fill-ups, pump stops, km per litre, fuel economy, or input.json containing fills with a "full" flag, even if they don't name the CSV.
---

# Fuel log -> fuel-economy.csv

You cannot run code, so do the arithmetic by hand, carefully, and write the file with the Write tool.

## Why the rules are what they are
Fuel economy is only trustworthy between two brim-full fills: the litres bought at the closing brim-full fill (plus any part-fills in between) exactly replace what was burned over that distance. Part-fills (`full: false`) don't mark a reliable fuel level, so they can't start or end an interval; they only add litres to the interval they fall in.

## Procedure
1. Read `input.json` (in the working folder). Take `fills` in the order given (already date order).
2. The first fill is brim-full (the log opens that way). It is the first anchor: its own litres are NOT counted (they refill the unknown prior trip). Set `anchor_km` = its odometer, `litres_acc` = 0.
3. Go through each later fill in order:
   - Add its `litres` to `litres_acc`.
   - If `full` is false: continue to the next fill.
   - If `full` is true: emit a row, then reset:
     - `from_km` = anchor_km
     - `to_km` = this fill's odometer
     - `km` = to_km - from_km
     - `litres` = litres_acc (sum of every part-fill since the anchor plus this full fill)
     - `km_per_litre` = km / litres **rounded down to a whole number** (truncate, never round up). Examples: 13.75 -> 13, 13.54 -> 13, 12.22 -> 12, exactly 14 -> 14. Check by multiplying: result x litres <= km < (result+1) x litres.
     - Then set anchor_km = this odometer and litres_acc = 0.
4. Part-fills after the final brim-full fill belong to no completed interval: drop them. No row for them.
5. If there is no completed interval (e.g. only one fill, or no later full fill), output just the header.

## Output
Write `fuel-economy.csv` in the same folder as `input.json`, exactly:
```
from_km,to_km,km,litres,km_per_litre
```
followed by one line per interval in order, plain integers, comma-separated, no spaces, no quotes, no extra columns, newline after each line. Do not include dates.

## Worked check
Fills: 60300 full 52; 60720 part 18; 61080 part 15; 61400 full 22; 61950 full 45.
- Anchor 60300. Add 18, 15, 22 = 55 at 61400 full -> `60300,61400,1100,55,20`.
- Anchor 61400. Add 45 at 61950 full -> `61400,61950,550,45,12` (550/45 = 12.2).

Another: 15020 full 44; 15390 part 20; 15710 full 26; 16130 full 31; 16400 part 15; 16610 part 12 -> rows `15020,15710,690,46,15` and `15710,16130,420,31,13`; the last two part-fills are dropped.

Before finishing, re-verify each row's sums and division, then confirm the file was written.
