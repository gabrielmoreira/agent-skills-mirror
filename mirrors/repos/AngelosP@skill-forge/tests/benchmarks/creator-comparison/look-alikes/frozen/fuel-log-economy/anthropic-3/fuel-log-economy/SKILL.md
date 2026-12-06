---
name: fuel-log-economy
description: Turn a van/vehicle fuel logbook (input.json with a "fills" array of {date, odometer, litres, full}) into fuel-economy.csv of km-per-litre for each brim-to-brim interval. Use whenever the user mentions a fuel log, fill-ups, pump stops, mileage, fuel economy, km per litre, or partial top-ups, even if they don't name the file.
---

# Fuel log economy

Read `input.json` in the working folder and write `fuel-economy.csv` next to it. You cannot run code, so do the arithmetic by hand, carefully, and double-check each number.

## Why the rule is shaped this way

Fuel economy is only trustworthy between two brim-full fills. A partial top-up doesn't reset the tank, so its litres belong to the interval that ends at the next brim-full fill. The first entry is the starting brim-full baseline: its litres were bought before the measured distance began, so they are never counted.

## Procedure

1. Read `fills` (already in date order; keep that order). Do not re-sort.
2. The first fill is the baseline. Set `from_km` = its odometer, and `litres` accumulator = 0.
3. Walk through the remaining fills in order:
   - Add the fill's `litres` to the accumulator.
   - If `full` is false, continue to the next fill.
   - If `full` is true, close an interval and emit one row:
     - `from_km` = odometer of the previous closing fill (or the baseline)
     - `to_km` = this fill's odometer
     - `km` = `to_km - from_km`
     - `litres` = accumulator (this fill's litres plus any partial fills since the previous full)
     - `km_per_litre` = `km / litres`, **rounded down** to a whole number (truncate, never round up: 13.75 becomes 13, 13.55 becomes 13)
   - Then set `from_km` = this odometer and reset the accumulator to 0.
4. Partial fills after the last brim-full fill belong to no completed interval; drop them (no row).

## Output format

Exactly this, with a trailing newline after the last line, no spaces, no quotes, integers only:

```
from_km,to_km,km,litres,km_per_litre
<row>
<row>
```

If there are no completed intervals, write only the header line.

## Check against a worked case

Fills: 15020 full 44; 15390 partial 20; 15710 full 26; 16130 full 31; 16400 partial 15; 16610 partial 12.
- Baseline 15020. Partial 20 accumulates; full at 15710 adds 26 → litres 46, km 690, 690/46 = 15 → `15020,15710,690,46,15`
- Full at 16130: litres 31, km 420, 420/31 = 13.5… → 13 → `15710,16130,420,31,13`
- Trailing partials 15 and 12 are dropped.

Before finishing, verify: each row's `from_km` equals the previous row's `to_km`, and every `km_per_litre` is the floor of km/litres (multiply back: result × litres ≤ km < (result+1) × litres).
