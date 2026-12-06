---
name: taxi-fare-rules
description: Prices a night's taxi journeys for a city taxi co-operative from input.json (journeys with ref, driver, start, km, waitMinutes, passengers, airport, booked, concession) and writes fares.csv and drivers.json using the co-operative's fare card (day/night tariff, flag fall, 20 km distance step, waiting, minimum fare, airport and large-party surcharges, concession halving, booking fee). Use whenever a task asks to price, fare, total or summarise taxi journeys, cab takings or per-driver takings, even if the rules are only partly restated.
---

# Taxi co-operative fare pricing

You cannot run code, so compute by hand, carefully, in **integer cents**. Never use decimals until the final formatting step. Do the arithmetic for every journey explicitly (write the steps in your reasoning) rather than estimating.

If the task text gives different numbers from the ones below, the task text wins; the order of steps stays the same.

## Fare card (defaults)

| Item | Day | Night |
|---|---|---|
| Flag fall | 400 | 550 |
| Per km, first 20 km | 200 | 260 |
| Per km, beyond 20 km | 100 | 130 |
| Minimum meter | 1000 | 1400 |

Only these inputs matter: start, km, waitMinutes, passengers, airport, booked, concession. Cab colour, payment method, vehicle ownership, tips and anything else in the file are irrelevant; ignore them.

## Per-journey procedure (do in this order)

1. **Tariff.** Convert start to minutes: `h*60+m`. Night if minutes >= 1320 (22:00) or minutes < 360 (06:00). Otherwise day. 06:00 exactly is day; 22:00 exactly is night. Only the start time counts, not where the journey ends.
2. **Distance charge.** `min(km,20) * fullRate + max(km-20,0) * halfRate`. The first 20 km always stay at the full rate; only the km beyond 20 get the half rate. (25 km by day = 20×200 + 5×100 = 4500.)
3. **Waiting charge.** If waitMinutes <= 3: 0. If waitMinutes >= 4: `60 * waitMinutes` (all minutes, the first 3 included). So 3 min = 0, 4 min = 240.
4. **Meter** = flag fall + distance + waiting.
5. **Minimum.** If meter < minimum for that tariff, set meter = minimum. This looks at the meter only; surcharges are added afterwards and never count toward the minimum.
6. **Surcharges** (added to the meter): +500 if airport is true AND booked is false (booked airport journeys pay no airport surcharge). +700 if passengers >= 5 (4 passengers: nothing). Call the result **S**.
7. **Concession.** If concession is true: `half = S / 2`. Every amount is a multiple of 10, so half is a multiple of 5; if half ends in 5 (half mod 10 = 5), add 5 to round up to the next 10. Equivalent: `ceil(S/20) * 10`. Check: S=5100 → 2550; S=1450 → 725 → 730. If concession is false, the amount stays S.
8. **Booking fee.** If booked is true, add 300 (never halved, added after the concession step). **fare** = amount + booking fee.
9. **Driver part** = fare − 300 if booked, else fare (the booking fee belongs to dispatch, not the driver).

Worked example: booked, 21:40 (day), 24 km, wait 5, 2 passengers, concession. Meter 400 + 4000 + 400 + 300 = 5100; no surcharges; half 2550; +300 = 2850 → "28.50"; driver part 2550.

Second example: not booked, 23:10 (night), airport, 3 km, wait 3, 5 passengers, no concession. Meter 550 + 780 + 0 = 1330 < 1400 → 1400. +500 +700 = 2600 → "26.00".

## Output formatting

- Dollars from cents: `cents/100` with exactly two decimals, no currency sign, no thousands separators. 5 cents-digit care: 705 → `7.05`, 60 → `0.60`, 100000 → `1000.00`. Do the split on the integer: whole = cents div 100, remainder padded to 2 digits.
- **fares.csv** (beside input.json): header line exactly `ref,tariff,fare`, then one row per journey: `ref,day|night,fare`. Copy ref exactly as in the input (quote the field only if it contains a comma or quote). One row per journey, none dropped or duplicated.
- **Row order**: working day starts at 06:00. Sort key = (0 if start >= 06:00 else 1, start minutes). So 06:00…23:59 ascending first, then 00:00…05:59 ascending. Input order is irrelevant. E.g. 23:50, 00:10, 05:59, 06:00 sorts as 06:00, 23:50, 00:10, 05:59. Check 22:00–23:59 journeys come before 00:xx ones.
- **drivers.json**: JSON array, one object per distinct driver name that has at least one journey: `{"driver": name, "journeys": integer count, "takings": "D.CC"}`. `journeys` is a JSON number; `takings` is a JSON string. Takings = sum of the driver parts in cents (step 9), then formatted. Sum cents first, format once at the end. Treat driver names as exact strings (don't merge differing case or spacing).
- **Driver order**: takings descending (compare as integer cents); ties by driver name ascending in ASCII order (uppercase letters sort before lowercase, space before letters).
- If there are no journeys: fares.csv holds only the header and drivers.json is `[]`.

## Method to avoid mistakes

1. Read input.json fully; count journeys.
2. Build a worksheet line per journey: ref | start minutes | tariff | dist | wait | meter | after-min | surcharges S | after concession | booking | fare | driver part.
3. Re-check the commonly missed points: 22:00 is night and 06:00 is day; the 20 km step is not a cliff; wait of exactly 3 is free; minimum before surcharges; airport waived when booked; 4 passengers no surcharge; fee not halved; takings exclude fees.
4. Sort, write both files, then verify: row count equals journey count, header is exact, every fare has two decimals, driver journey counts sum to the total.
