---
name: taxi-fare-rules
description: "Use this skill when pricing a night's taxi journeys for a city taxi co-operative from a fare card: working out day/night tariff, meter, waiting, airport and large-party surcharges, concession halving and booking fees, then producing a fares.csv per-journey fare list and a drivers.json takings summary from input.json. Not for general ride-hailing estimates or tip splitting."
---

# Taxi co-operative fare pricing

## When to use
Use for a batch of journeys (`input.json`) that must be priced by the co-operative's fare card. Cab colour, payment method, vehicle ownership and tips never affect a fare: ignore them.

## Input
`input.json` in the working folder: `journeys` array of `{ref, driver, start, km, waitMinutes, passengers, airport, booked, concession}`. `start` is "HH:MM" 24-hour; `km`, `waitMinutes` whole numbers; the other three flags are booleans. Refs are unique, no two start times equal. If the file is missing or a field is absent, state what you assumed (absent boolean = false, absent number = 0) and continue; do not ask.

## Per-journey calculation
Work in integer cents. Let `m = hours*60 + minutes` of `start`.

1. **Tariff**: night if `m >= 1320` (22:00) or `m < 360` (06:00); otherwise day. 06:00 exactly = day, 22:00 exactly = night. Only the start matters.
2. **Rates**: day flag 400, rate 200, minimum 1000. Night flag 550, rate 260, minimum 1400.
3. **Distance** = `min(km,20) * rate + max(km-20,0) * rate/2`. (Half rate: 100 day, 130 night; first 20 km stay full rate.) km = 0 gives 0.
4. **Waiting** = `0` if `waitMinutes <= 3`, else `60 * waitMinutes` (all minutes charged, the first 3 included). So 3 → 0, 4 → 240.
5. **Meter** = flag + distance + waiting. If `meter < minimum` then `meter = minimum` (equal stays). Minimum applies to the meter alone, before surcharges.
6. **Surcharges** (added to meter): airport `+500` if `airport` and not `booked`; `+700` if `passengers >= 5` (4 or fewer: 0). `S = meter + surcharges`.
7. **Concession**: if `concession`, `S = ceil(S / 20) * 10` (half of S; if the half ends in 5 round up to the next 10). Since every S is a multiple of 10, this equals S/2 when S/20 is whole, else S/2 + 5. Otherwise S is unchanged.
8. **Booking fee**: if `booked`, `fare = S + 300` (never halved); else `fare = S`.
9. `takings_part = fare - 300` if booked, else `fare` (booking fee belongs to dispatch, not the driver).

Never round anywhere else. Double-check each journey's flags before finalising; the booked flag both waives the airport surcharge and adds the fee.

## Outputs (beside input.json)
### fares.csv
Header `ref,tariff,fare`, one row per journey, `tariff` = `day` or `night`, `fare` = cents/100 with exactly two decimals, no currency sign (e.g. `28.50`, `10.00`). Lines end with a newline; no quoting unless a ref contains a comma or quote.

Order rows by working-day key `k = (m - 360) mod 1440` (i.e. `m - 360` if `m >= 360`, else `m + 1080`), ascending: 06:00–23:59 first in time order, then 00:00–05:59 in time order.

### drivers.json
JSON array, one object per driver that has at least one journey: `{"driver": name, "journeys": count, "takings": "64.30"}`. `journeys` is an integer; `takings` is a string, the sum of that driver's `takings_part` in cents / 100 with exactly two decimals. Sort by takings descending (compare cents as integers), ties by driver name ascending in ASCII (uppercase before lowercase; compare byte by byte). Driver names are matched exactly as written.

## Method for an agent without code execution
Write a working table (ref, m, tariff, distance, waiting, meter, surcharges, concession, fare, takings_part) for each journey in a scratch note in your reply or a temporary file, computing each column step by step; re-add each total once. Then sort by `k`, write fares.csv, aggregate by driver, sort, write drivers.json. Delete any temporary file afterwards.

## Worked example
Booked, start 21:40 (m=1300, day), 24 km, wait 5, 2 passengers, concession.
Distance = 20×200 + 4×100 = 4400; waiting = 300; meter = 400+4400+300 = 5100 (≥1000). No surcharges. S = 5100 → 2550. Fare = 2550+300 = 2850 → `28.50`; takings_part = 2550 → driver gets 25.50.

Night edge: start 22:00, 2 km, wait 0, 1 passenger, airport, not booked: meter = 550+520 = 1070 <1400 → 1400; +500 = 1900 → `19.00`.
