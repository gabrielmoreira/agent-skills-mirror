---
name: taxi-fare-rules
description: Prices taxi co-operative journeys from the fare card (input.json with journeys of start time, km, waiting minutes, passengers, airport, booked and concession flags) and writes fares.csv and drivers.json. Use when asked to price up taxi journeys or total a night's driver takings.
---

# Taxi fare rules

Read `input.json` and write exactly two files beside it: `fares.csv` and `drivers.json`. Do not change `input.json` and do not leave any other files behind.

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

All amounts are in cents.

## Pricing one journey, in this order

1. **Tariff:** night if `start` is 22:00 or later, or before 06:00. Exactly 22:00 = night. Exactly 06:00 = day.
2. **Meter** = flag + distance + waiting.
   - Flag: day 400, night 550.
   - Distance: first 20 km at 200 (day) / 260 (night) per km; each km **beyond** the 20th at 100 (day) / 130 (night). The first 20 km stay at full rate.
   - Waiting: `waitMinutes` of 3 or less = 0. More than 3 = 60 × **all** the minutes (5 minutes → 300).
3. **Minimum:** if the meter is below 1000 (day) / 1400 (night), raise it to that. Check the meter alone, before surcharges.
4. **Surcharges**, added to the meter:
   - airport pick-up: +500, **but not** when `booked` is true;
   - 5 or more passengers: +700 (4 passengers: nothing).
5. **Concession** (`concession` true): halve meter + surcharges; if the half ends in 5 cents, round up to the next 10 (2555 → 2560).
6. **Booking fee** (`booked` true): add 300 after step 5. It is never halved.
7. The fare is the result.

## fares.csv

Header `ref,tariff,fare`; `tariff` is `day` or `night`; `fare` in dollars with two decimals (2850 → `28.50`).

Order by the working day that starts at 06:00: journeys starting 06:00–23:59 first, in time order, then journeys 00:00–05:59, in time order.

## drivers.json

JSON array of `{"driver", "journeys", "takings"}` per driver. `takings` = sum of the driver's fares **minus the booking fees** (300 for each booked journey), as a string in dollars with two decimals, e.g. `"64.30"`.

Order: takings largest first; equal takings by driver name in ascending ASCII order.

## Checks

- Re-check journeys starting at exactly 22:00 or 06:00, over 20 km, with exactly 3 minutes of waiting, at the airport, and with 4 or 5 passengers.
- A booked airport journey pays the booking fee but no airport surcharge.
