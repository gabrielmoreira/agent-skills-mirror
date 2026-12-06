---
name: taxi-fare-rules
description: Price a night's taxi journeys for a city taxi co-operative from input.json (journeys with ref, driver, start, km, waitMinutes, passengers, airport, booked, concession) using the co-operative's fare card, and write fares.csv and drivers.json. Use whenever the user asks to price, fare, total or summarise taxi journeys, driver takings, night/day tariff, airport or booking surcharges, or concession fares, even if they don't name the skill.
---

# Taxi fare rules

You cannot run code, so do all arithmetic by hand, carefully, in **integer cents**. Convert to dollars only when writing output. Work one journey at a time and write the steps down (in your reasoning or a scratch note) before writing the files. Re-check every journey's sums once; hand arithmetic slips are the main risk.

Only these inputs affect a fare: start, km, waitMinutes, passengers, airport, booked, concession. Ignore cab colour, payment method, vehicle ownership, tips, and any other field.

## Per-journey procedure (cents)

1. **Tariff** from `start` (HH:MM). Night if start >= 22:00 or start < 06:00 (i.e. 22:00 through 05:59). Day if 06:00 through 21:59. Exactly 06:00 is day; exactly 22:00 is night. Only the start time matters.
2. **Rates**
   - Day: flag 400, per km 200, beyond-20th-km rate 100, minimum 1000.
   - Night: flag 550, per km 260, beyond-20th-km rate 130, minimum 1400.
3. **Distance charge**: first min(km,20) km at the full rate, plus max(km-20,0) km at the half rate. (The first 20 km stay full price.)
4. **Waiting charge**: if waitMinutes <= 3, 0. Otherwise 60 x waitMinutes (all minutes, including the first 3).
5. **Meter** = flag + distance + waiting. If meter < minimum, meter = minimum (equal to minimum stays). Do this before any surcharge.
6. **Surcharges** added to the meter:
   - Airport: +500 if airport is true AND booked is false. Booked airport journeys get no airport surcharge.
   - Passengers >= 5: +700. 4 or fewer: nothing.
   Subtotal = meter + surcharges.
7. **Concession** (concession true): fare = subtotal / 2. Subtotal is always a multiple of 10, so the half is a whole number of cents; if the half ends in 5 (last digit 5), add 5 to round up to the next 10. Otherwise keep it. If concession is false, fare = subtotal.
8. **Booking fee**: if booked is true, add 300 (never halved). Result = fare paid.
9. **Driver share** of the journey = fare paid minus 300 if booked (i.e. the value after step 7).

Worked check: booked, 21:40, 24 km, 5 min wait, 2 pax, concession: day; wait charge 5x60=300, distance 20x200+4x100=4400, meter 400+4400+300=5100; half 2550; +300 = 2850 -> "28.50"; driver share 2550.

Another: night, 10 km, 3 min wait, 1 pax, no extras: 550+2600+0=3150 -> "31.50". Night, 1 km, hailed airport: 550+260=810 < 1400 -> 1400, +500 = 1900 -> "19.00".

## Output 1: fares.csv (beside input.json)

- Header line exactly `ref,tariff,fare`, then one row per journey, no quoting, no extra blank lines other than a normal trailing newline.
- `tariff` is `day` or `night`. `fare` is cents/100 with exactly two decimals, no currency sign (e.g. 1900 -> 19.00, 5 -> 0.05, 100005 -> 1000.05).
- Order: by minutes since 06:00 of the working day. Journeys starting 06:00-23:59 first in ascending time, then 00:00-05:59 in ascending time. Sort key = (hour*60+minute - 360), adding 1440 if the result is negative. Start times are unique so there are no ties.
- Keep `ref` exactly as given.

## Output 2: drivers.json (beside input.json)

- JSON array of `{"driver": ..., "journeys": <integer>, "takings": "<dollars, exactly two decimals>"}`.
- One object per distinct driver name (exact string match). journeys = count of their journeys; takings = sum of driver shares (step 9, i.e. fares without booking fees) in cents, then converted to dollars as a string.
- Sort by takings descending (compare the cent totals numerically, not as text); ties by driver name ascending in ASCII order (uppercase letters before lowercase, so "Zed" < "abe"; compare character by character).
- Valid JSON: journeys is a number, takings and driver are strings.

## Before finishing

- Row count in fares.csv equals the number of journeys in input.json; every ref appears once.
- Sum of driver journeys equals the journey count.
- Re-verify edge cases: start exactly 06:00 / 22:00 / 00:00-05:59; km exactly 20 or under 20 (no half-rate part); wait 3 vs 4 (4 min = 240); minimum applied before surcharge; booked airport has no 500; 4 vs 5 passengers; concession halves surcharges too but not the booking fee; half ending in 5 rounds up by 5.
- If input has an empty journeys array, write only the header to fares.csv and `[]` to drivers.json.
