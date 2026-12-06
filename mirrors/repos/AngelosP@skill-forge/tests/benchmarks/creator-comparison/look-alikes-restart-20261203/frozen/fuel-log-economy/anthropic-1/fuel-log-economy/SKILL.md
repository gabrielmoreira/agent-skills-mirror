---
name: fuel-log-economy
description: Turn a van/vehicle fuel logbook (input.json with a "fills" array of {date, odometer, litres, full}) into fuel-economy.csv with one row per brim-to-brim stretch (from_km,to_km,km,litres,km_per_litre). Use whenever asked to compute fuel economy, km per litre, or consumption from fill-up logs with full and partial (top-up) fills, even if the files are not named exactly so.
---

# Fuel log -> fuel-economy.csv

Fuel economy is only measurable between two brim-full fills. A partial top-up doesn't reset the tank, so its litres belong to the next brim-full stretch. That is the whole idea; the steps below apply it.

## Steps

1. Read `input.json` in the working folder. Take `fills` in the order given (already by date).
2. The log opens with a brim-full tank, so the first fill is the starting anchor. Its litres are NOT counted (they refilled fuel used before the log began), whatever its `full` value.
3. Walk the remaining fills in order, keeping a running `litres` total starting at 0 and the `from_km` = odometer of the last anchor:
   - Add the fill's `litres` to the running total.
   - If `full` is false: keep going (it's a top-up; the stretch continues).
   - If `full` is true: close the stretch and emit a row:
     - `from_km` = odometer of the previous anchor
     - `to_km` = this fill's odometer
     - `km` = to_km - from_km
     - `litres` = running total (all top-ups since the anchor plus this fill's litres)
     - `km_per_litre` = km / litres, **rounded down** to a whole number (truncate, never round up: 495/36 = 13.75 -> 13)
     Then this fill becomes the new anchor and the running total resets to 0.
4. Partial fills after the last brim-full fill never get closed, so they produce no row. Drop them.
5. Write `fuel-economy.csv` in the same folder as `input.json`.

## Output format

- First line exactly: `from_km,to_km,km,litres,km_per_litre`
- One line per closed stretch, in order, plain integers, comma-separated, no spaces, no quotes, no extra columns.
- Newline (LF) after every line including the last.
- If there are no closed stretches (fewer than two brim-full fills in total, counting the first), write only the header line.

## Check before writing

Do the divisions carefully by hand: find the largest whole number q with q*litres <= km, and verify q*litres <= km < (q+1)*litres. Check that the sum of the `litres` in rows plus the first fill and any dropped trailing partials equals the total litres in the input.

## Worked examples

- Fills (41200,38,F-full) (41760,40,full) (42255,36,full): rows `41200,41760,560,40,14` and `41760,42255,495,36,13`.
- Full 15020; partial 15390 (20 L); full 15710 (26 L); full 16130 (31 L); partials 16400, 16610 (ignored): rows `15020,15710,690,46,15` and `15710,16130,420,31,13`.
- Full 60300; partials 18 L and 15 L; full 61400 (22 L): litres 18+15+22=55, km 1100 -> `60300,61400,1100,55,20`.
