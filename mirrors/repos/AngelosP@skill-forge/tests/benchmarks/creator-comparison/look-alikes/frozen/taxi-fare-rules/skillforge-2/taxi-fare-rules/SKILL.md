---
name: taxi-fare-rules
description: "Use this skill when the user wants a night's taxi journeys priced from the co-operative's fare card: computing each fare (day/night tariff, meter, minimum, airport and large-party surcharges, concession halving, booking fee) and writing a fares.csv and per-driver takings drivers.json from input.json. Not for tips, payment reconciliation or general ride-hailing pricing."
---

# Taxi co-operative fare pricing

## Inputs
`input.json` in the working folder: `journeys` array of `{ref, driver, start "HH:MM", km, waitMinutes, passengers, airport, booked, concession}`. Refs are unique; start times are unique. If the file or a field is missing, stop and report it; do not guess values. Ignore cab colour, payment method, vehicle ownership and tips: they never affect a fare.

## Per-journey calculation (all integers, in cents)
Let `t` = start as minutes since midnight (`h*60+m`).

1. Tariff: night if `t >= 1320` (22:00) or `t < 360` (06:00); otherwise day. Only the start time matters.
2. Rates: day flag 400, rate 200, minimum 1000. Night flag 550, rate 260, minimum 1400.
3. Distance = `rate*min(km,20) + (rate/2)*max(km-20,0)`. (km 0 gives 0.)
4. Waiting = `0` if `waitMinutes <= 3`, else `60*waitMinutes` (all minutes, including the first 3).
5. Meter = flag + distance + waiting. If meter < minimum, meter = minimum. Check the minimum now, before surcharges.
6. Surcharges: `+500` if `airport` and not `booked`; `+700` if `passengers >= 5` (4 or fewer adds nothing).
   `sub = meter + surcharges`.
7. Concession: if true, `sub = sub/2`. `sub` is always a multiple of 10 before halving or not; if the half ends in 5 (i.e. `sub_before % 20 == 10`), round up to the next 10: `half = (sub_before + 10)/2`. Otherwise `half = sub_before/2`. (Check: 5100→2550; 1010→510; 1030→520.)
8. `takings_amount = sub` (the value after step 7, no booking fee).
9. If `booked`: `fare = takings_amount + 300`, else `fare = takings_amount`. The booking fee is never halved.

Fare in dollars = `fare/100` with exactly two decimals, no currency sign (e.g. 2850 → `28.50`; 5 → `0.05`).

## Outputs (write beside input.json)
**fares.csv**: header `ref,tariff,fare`, one row per journey, `tariff` = `day` or `night`. Order by working-day sort key: journeys with `t >= 360` first in ascending `t`, then journeys with `t < 360` in ascending `t`. Use newline line endings; no quoting needed unless a ref contains a comma or quote (then CSV-quote it).

**drivers.json**: JSON array of `{"driver": name, "journeys": count (number), "takings": "D.CC" (string)}`. Takings = sum of `takings_amount` (step 8, fare without booking fees) for that driver's journeys, summed in cents, then formatted with two decimals. Sort by takings descending (compare in cents), ties by driver name ascending in ASCII order (byte order: uppercase before lowercase). Include every driver who appears, even if takings are 0. An empty journeys array gives a header-only CSV and `[]`.

## Procedure
1. Read input.json. For each journey, write out the steps above on scratch lines (tariff, meter, surcharges, concession, booking) and double-check the arithmetic, especially the km>20 split and the wait rule.
2. Sort per the working-day key and write fares.csv.
3. Aggregate per driver, sort, write drivers.json.
4. Re-read both files: row count equals journey count, every fare has two decimals, driver journey counts sum to the total.

## Worked example
Booked, 21:40, 24 km, 5 min wait, 2 passengers, concession. Day tariff. Distance 20*200 + 4*100 = 4400; wait 5*60 = 300; meter 400+4400+300 = 5100 (≥1000). No surcharges. Half = 2550. Takings 2550; fare 2550+300 = 2850 → `28.50`. Driver takings include `25.50`.

Another: 22:00, 2 km, 1 min wait, airport, not booked, 5 passengers. Night; meter 550+520 = 1070 < 1400 → 1400. +500 +700 = 2600. Fare `26.00`.
