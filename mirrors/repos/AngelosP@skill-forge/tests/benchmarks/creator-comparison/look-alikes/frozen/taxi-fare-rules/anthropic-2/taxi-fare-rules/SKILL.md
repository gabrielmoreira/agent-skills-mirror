---
name: taxi-fare-rules
description: Price a night's taxi journeys for a city co-operative from input.json (journeys with ref, driver, start, km, waitMinutes, passengers, airport, booked, concession) using the co-operative's fare card, then write fares.csv and drivers.json. Use whenever the task involves taxi fares, meter, night/day tariff, airport or booking surcharges, concession halving, or per-driver takings, even if the fare card is only described in the prompt.
---

# Taxi fare rules

You cannot run code, so compute by hand, carefully, one journey at a time, in integer cents. Only convert to dollars when writing output. Only the fields in input.json and the rules below matter. Ignore cab colour, payment method, vehicle ownership and tips. If the task prompt states different numbers from this skill, the prompt's numbers win; keep the same structure.

## Per-journey calculation (work in cents)

Write a short worksheet line for every journey so errors are checkable.

1. **Tariff.** Convert start HH:MM to minutes m = 60*HH + MM. Night if m >= 1320 (22:00) or m < 360 (06:00); otherwise day. 06:00 exactly is day, 22:00 exactly is night. Only the start counts.
2. **Rates.** Day: flag 400, rate 200, half-rate 100, minimum 1000. Night: flag 550, rate 260, half-rate 130, minimum 1400.
3. **Distance** = rate * min(km, 20) + half-rate * max(km - 20, 0). Exactly 20 km is all full rate; 21 km is 20 full + 1 half.
4. **Waiting.** If waitMinutes <= 3 the charge is 0. Otherwise 60 * waitMinutes (all minutes, including the first 3). So 3 min = 0, 4 min = 240.
5. **Meter** = flag + distance + waiting. If meter < minimum, meter = minimum (equal to minimum stays). The minimum is tested on the meter only, before surcharges; surcharges never get absorbed into it.
6. **Surcharges**, added to the meter: +500 if airport is true AND booked is false (waived when booked). +700 if passengers >= 5 (4 or fewer: nothing). They are independent.
7. **Concession.** subtotal = meter + surcharges. If concession is true: half = subtotal / 2; if half ends in 5 cents (half mod 10 = 5), add 5 to round up to the next 10. Every figure on the card is a multiple of 10, so half is a multiple of 5. If not concession, subtotal unchanged.
8. **Booking fee.** If booked, add 300 (never halved, added after the concession step).
9. **fare** = result of step 8. **takings share** = fare minus 300 if booked, else fare (the booking fee goes to dispatch, not the driver; the surcharges and concession stay in).

Worked check: booked, 21:40, 24 km, 5 min wait, 2 pax, concession: day; 400+4000+400+300 = 5100; half 2550; +300 = 2850 -> 28.50; takings share 2550.

Another: night 23:00, 25 km, wait 3, 5 pax, airport, not booked, no concession: 550 + 5200 + 650 = 6400 (wait 0); +500 +700 = 7600 -> 76.00.

## fares.csv

Write beside input.json. Header exactly `ref,tariff,fare`, then one row per journey (every journey, none skipped), `tariff` = `day` or `night`, fare = cents/100 with exactly two decimals, no currency sign, no thousands separator (e.g. 5 cents -> 0.05, 100000 -> 1000.00). Use the ref exactly as given.

**Row order** (working day 06:00 to 05:59): first journeys with m >= 360 in ascending m, then journeys with m < 360 in ascending m. Starts are unique so there are no ties. Do not sort by ref or by input order; first assign each journey its minutes, then sort. A journey at 00:00 comes after one at 23:59; 05:59 is last; 06:00 is first.

## drivers.json

One object per distinct driver name (compare names exactly, case-sensitive, as written in the input): `{"driver": name, "journeys": count, "takings": "D.CC"}`. takings = sum in cents of the takings shares (step 9), converted to a string with exactly two decimals. Sum cents as integers, then convert once. Sort by takings cents descending; ties by driver name ascending in ASCII order (byte order: all uppercase letters before lowercase, digits before letters, space before everything). Write a valid JSON array, takings as strings, journeys as numbers.

## Before finishing

- Journey count in fares.csv equals the count in input.json; drivers' journeys sum to it.
- Sum of driver takings in cents = sum of all fares - 300 * (number of booked journeys).
- Re-verify every concession journey (rounding) and every journey with km > 20, wait 3 or 4, exact boundary times, or a total near the minimum.
- If journeys is empty, write the header only and `[]`.
