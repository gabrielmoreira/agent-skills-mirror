---
name: fuel-log-economy
description: "Use this skill when a user wants fuel economy (km per litre) worked out from a vehicle fuel logbook of pump stops, including brim-full versus partial top-up fills, e.g. 'calculate fuel economy from my fill-up log', 'km per litre between full tanks', or turning input.json fills into fuel-economy.csv. Not for cost, price, or litres-per-100km reports."
---

# Fuel log economy

Turn a list of fuel fills into one CSV row per stretch between brim-full tanks.

## Input
Read `input.json` in the working folder: `{"fills": [{date, odometer, litres, full}, ...]}`, in date order.
- `odometer`: whole km. `litres`: whole litres. `full`: true = filled to the brim, false = partial top-up.
- The first fill is a brim-full tank and is the starting baseline.

## Output
Write `fuel-economy.csv` beside `input.json` (overwrite if present). Exact format:
- Header line: `from_km,to_km,km,litres,km_per_litre`
- One line per segment, integers only, no quotes, no spaces, LF line endings, final newline.

## Algorithm
Do it by hand, carefully, writing intermediate sums out.
1. Let `start` = odometer of the first fill. Its litres are NOT counted (they filled the tank before the log began). Let `acc = 0`.
2. Walk the remaining fills in order. For each fill: `acc = acc + litres`.
3. If the fill has `full: false`, continue (no row).
4. If `full: true`, it closes a segment:
   - `from_km = start`, `to_km = this odometer`
   - `km = to_km - from_km`
   - `litres = acc`
   - `km_per_litre = floor(km / litres)` — integer division, truncate, NEVER round (495/36 = 13.75 → 13).
   - Append the row, then set `start = to_km`, `acc = 0`.
5. Partial fills after the last full fill never close a segment: ignore them (no row).
6. If there are no closed segments (zero or one fill, or no later full fill), write only the header line.

Why: partial top-ups only count once a later brim-full fill proves how much fuel was really used since the last brim-full.

## Edge cases
- If `litres` of a segment is 0, or `km` is negative (bad data), skip that row's division: omit the row, and state it in your reply. Do not invent values. `km` = 0 with litres > 0 gives `km_per_litre` 0.
- If the first fill has `full: false`, still treat it as the baseline (the log is stated to open full), and mention it in the reply.
- Empty `fills` or a missing file: tell the user; write header-only CSV only for an empty array.
- Don't reorder fills; trust the given order. Dates are not used in calculations.

## Worked example
Fills: (15020, 44, full), (15390, 20, partial), (15710, 26, full), (16130, 31, full), (16400, 15, partial), (16610, 12, partial).
- start = 15020. 15390: acc=20. 15710: acc=46, full → row `15020,15710,690,46,15` (690/46 = 15). start=15710.
- 16130: acc=31, full → `15710,16130,420,31,13` (420/31 = 13.5…→13).
- 16400, 16610 partial, trailing → ignored.

```csv
from_km,to_km,km,litres,km_per_litre
15020,15710,690,46,15
15710,16130,420,31,13
```

After writing, re-read the CSV and recheck each row's arithmetic. Reply with a short summary.
