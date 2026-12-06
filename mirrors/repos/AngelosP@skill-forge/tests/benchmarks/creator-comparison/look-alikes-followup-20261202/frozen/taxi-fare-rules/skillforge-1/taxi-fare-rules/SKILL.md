---
name: taxi-fare-rules
description: "Use this skill when the user wants a night's taxi journeys priced under a taxi co-operative's fare card (flag fall, day/night tariff, km and waiting charges, minimum fare, airport/passenger surcharges, concession halving, booking fee) and wants per-journey fares and per-driver takings produced, e.g. from a journeys list in input.json into fares.csv and drivers.json. Not for tips, payment reconciliation, or other cities' tariffs."
---

# Taxi co-operative fare rules

Price every journey in `input.json` with the fare card below, then write `fares.csv` and `drivers.json` next to `input.json`. You cannot run code: compute by hand, carefully, in integer cents.

## Input
`input.json` has `journeys`: array of `{ref, driver, start "HH:MM", km, waitMinutes, passengers, airport, booked, concession}`. Refs are unique; start times are unique. Ignore cab colour, payment method, vehicle ownership and tips: they never change a fare. If a field is missing, treat booleans as false and numbers as 0, and note it in your reply. If `input.json` is absent, say so and stop.

## Per-journey calculation (all cents, integers)
Let `m = hours*60 + minutes` of `start`.
1. Tariff: `night` if `m >= 1320` (22:00) or `m < 360` (06:00); else `day`. 06:00 is day, 22:00 is night. Only the start matters.
2. Rates: day flag 400, rate 200, minimum 1000. Night flag 550, rate 260, minimum 1400.
3. Distance: `dist = min(km,20)*rate + max(km-20,0)*(rate/2)`. (Half rates: 100 day, 130 night; first 20 km at full rate.) km 0 gives 0.
4. Wait: `wait = 0` if `waitMinutes <= 3`, else `waitMinutes*60` (all minutes, first 3 included). So 3 min = 0, 4 min = 240.
5. `meter = flag + dist + wait`. If `meter < minimum` then `meter = minimum` (equal stays). Minimum is checked before surcharges.
6. Surcharges: `+500` if `airport` and not `booked` (waived when booked); `+700` if `passengers >= 5` (4 or fewer add nothing). `S = meter + surcharges`.
7. Concession: if `concession`, `H = S/2`; if `H mod 10 == 5` then `H = H + 5`. Else `H = S`. (S is always a multiple of 10, so H ends in 0 or 5.)
8. Booking fee: if `booked`, `fare = H + 300` (never halved), else `fare = H`.
9. `takings_j = fare - 300` if booked, else `fare`.

## Output
**fares.csv**: header `ref,tariff,fare`, one row per journey, `fare` = `fare/100` with exactly two decimals, no currency sign (e.g. `28.50`, `10.00`). Order by working day: journeys with `m >= 360` first ascending by `m`, then journeys with `m < 360` ascending by `m`. Newline after each row.

**drivers.json**: JSON array of `{"driver": name, "journeys": int count, "takings": "D.CC"}` per distinct driver. `takings` = sum of `takings_j` (cents, so excludes booking fees), formatted as a string with exactly two decimals. Sort by takings descending (compare cents numerically); ties by driver name ascending in ASCII (uppercase before lowercase, compare character by character). Names are used exactly as given.

Empty `journeys`: CSV has the header only; drivers.json is `[]`.

## Method tips
- Work in a table: one line per journey with tariff, dist, wait, meter, S, H, fare, takings_j. Re-check each arithmetic step; then re-sum each driver's takings.
- Format cents `c` as `floor(c/100)` + "." + two-digit `c mod 100`.
- After writing, re-read both files to verify row count equals journey count and the sum of driver journeys equals it too.

## Worked example
Booked, 21:40, 24 km, wait 5, 2 passengers, concession. Day tariff (1300 < 1320). dist = 20*200 + 4*100 = 4400; wait = 300; meter = 400+4400+300 = 5100 (>1000). No surcharges. H = 2550 (ends in 0). fare = 2850 -> `28.50`. takings_j = 2550 -> driver gets 25.50.
Half-rounding case: S = 1410 gives H = 705 -> 710.
