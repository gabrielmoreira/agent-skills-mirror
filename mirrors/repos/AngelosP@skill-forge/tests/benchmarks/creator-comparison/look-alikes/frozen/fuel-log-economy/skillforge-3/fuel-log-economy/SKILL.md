---
name: fuel-log-economy
description: "Use this skill when a user wants fuel economy (km per litre) worked out from a logbook of fuel fills with dates, odometer readings, litres and full/partial tank flags, e.g. 'calculate my van's mileage from input.json' or 'write fuel-economy.csv'. Handles top-up (partial) fills correctly. Not for cost, price or L/100km reports."
---

# Fuel economy from a fill log

## When to use
A fuel log (`input.json`) has `fills`: array of `{date, odometer, litres, full}` in date order. `odometer` = whole km, `litres` = whole litres, `full` = true if the tank was filled to the brim. The first fill is a brim-full tank. Output: `fuel-economy.csv` beside `input.json`.

Do not use for cost, price, or other units/layouts; adapt only if the user asks.

## Method
Economy can only be measured between two brim-full fills. Partial fills in between add litres but do not end a segment.

1. Read `input.json`. Keep the fills in the given order (do not re-sort).
2. Take the list of fills whose `full` is true: F0, F1, F2, ... (in order). Only these mark segment boundaries.
3. For each consecutive pair (Fa, Fb) of full fills, emit one row:
   - `from_km` = Fa.odometer
   - `to_km` = Fb.odometer
   - `km` = to_km − from_km
   - `litres` = sum of `litres` of every fill positioned AFTER Fa up to AND INCLUDING Fb (partials between plus Fb). Fa's own litres are never counted (they refilled the previous segment).
   - `km_per_litre` = floor(km / litres), i.e. integer division that TRUNCATES, never rounds. 13.75 → 13, 13.99 → 13.
4. Partial fills after the last full fill are ignored (segment not closed). Fewer than two full fills → header only, no rows.
5. Write `fuel-economy.csv` as below.

## Output format
- Header exactly: `from_km,to_km,km,litres,km_per_litre`
- One row per segment, chronological, plain integers, comma separated, no quotes, no spaces, `\n` line endings, trailing newline.

## Edge cases
- `litres` = 0 in a segment (division by zero): leave `km_per_litre` empty (`...,0,`) and mention it in your reply.
- `km` of 0 gives 0; a negative km (odometer going backwards) is bad data: still write the row using truncation toward zero, and warn the user.
- Empty or missing `fills`: write header only.
- Do not invent values; do not ask questions, just apply the rules.

## Worked example
Fills (odometer, litres, full): (15020,44,T) (15390,20,F) (15710,26,T) (16130,31,T) (16400,15,F) (16610,12,F)

- Full fills: 15020, 15710, 16130.
- 15020→15710: km 690; litres 20+26 = 46; 690/46 = 15.
- 15710→16130: km 420; litres 31; 420/31 = 13.55 → 13.
- Trailing partials (16400, 16610) ignored.

```csv
from_km,to_km,km,litres,km_per_litre
15020,15710,690,46,15
15710,16130,420,31,13
```

## Check before finishing
Re-add litres per segment, confirm each `to_km` equals the next row's `from_km`, and confirm the file is saved next to `input.json`. No scripts are needed; do the arithmetic by hand carefully.
