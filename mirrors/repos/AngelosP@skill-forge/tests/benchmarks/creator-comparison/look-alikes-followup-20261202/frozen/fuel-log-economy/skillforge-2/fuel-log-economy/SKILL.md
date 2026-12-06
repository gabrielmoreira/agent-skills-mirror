---
name: fuel-log-economy
description: "Use this skill when a user wants fuel economy (km per litre) worked out from a vehicle fuel logbook of fill-ups with odometer readings, litres and full/partial tank flags, e.g. 'calculate mileage between full tanks from my fills' or 'make a fuel-economy.csv from input.json'. Not for cost, price or litres-per-100km reports."
---

# Fuel log economy

Turn a list of fuel fills into a CSV of km per litre for each full-tank-to-full-tank stretch.

## Input
Read `input.json` in the working folder:
`{"fills": [{"date", "odometer", "litres", "full"}, ...]}` in date order. `odometer` is whole km, `litres` whole litres, `full` is true (brim-full) or false (top-up). The log starts with a brim-full tank, so fills[0] is the starting reference regardless of its `full` value.

## Output
Write `fuel-economy.csv` in the same folder as `input.json`.
- Line 1 exactly: `from_km,to_km,km,litres,km_per_litre`
- One line per segment, in order, comma-separated integers, no spaces, no quotes, `\n` line ends, final newline.

## Algorithm
1. Set `start = fills[0]`. Set `litres = 0`.
2. For each later fill `f`, in order:
   - `litres = litres + f.litres`
   - If `f.full` is true, emit a segment:
     - `from_km = start.odometer`
     - `to_km = f.odometer`
     - `km = to_km - from_km`
     - `litres` = the running total
     - `km_per_litre = floor(km / litres)` (integer division, truncated, NOT rounded: 13.75 gives 13)
     then set `start = f`, `litres = 0`.
   - If `f.full` is false, only add its litres; do not emit.
3. Fills after the last full fill (an unfinished stretch) produce no row.
4. Partial fills are never a segment boundary; their litres belong to the next full fill's segment.

Why: a top-up only counts once the tank is brim-full again, so fuel used is known only at full fills.

## Edge cases
- Fewer than 2 fills, or no full fill after the first: write the header line only.
- Segment `litres` is 0 (only possible with bad data): leave `km_per_litre` empty, keep the row.
- `km` negative (odometer went backwards): still emit using the formula; floor goes toward negative infinity. Mention it in your reply.
- Do not round, add units, or add extra columns or rows.

## Worked example
Fills (odometer, litres, full): (15020,44,T) (15390,20,F) (15710,26,T) (16130,31,T) (16400,15,F) (16610,12,F)
- Start 15020. Add 20, add 26 → 46 litres at full 15710: km 690, 690/46 = 15 → `15020,15710,690,46,15`
- Start 15710. Add 31 at full 16130: km 420, 420/31 = 13.5 → 13 → `15710,16130,420,31,13`
- Last two partials: no row.

```csv
from_km,to_km,km,litres,km_per_litre
15020,15710,690,46,15
15710,16130,420,31,13
```

## Check before finishing
Re-read the file: header correct, integers only, row count equals the number of full fills after the first.
