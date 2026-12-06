---
name: toll-road-charges
description: "Use this skill when the user wants to bill business accounts for motorway toll road journeys: compute per-journey tolls from marker-post distances, vehicle-class rates, a minimum charge and a peak-time surcharge, then produce a per-journey toll CSV and a per-account totals summary from input.json."
---

# Toll road charges

Bill accounts for toll-road journeys. Work by reading `input.json` and writing two files beside it. Do all arithmetic by hand in whole integers; never use floating point or rounding by feel.

## When to use
- Use for input.json shaped as: `ratePerKmCents` {car, van, lorry}, `minimumCents`, `peak` {from, to} (HH:MM, 24h), `peakPercent` (whole number), `journeys` [{ref, account, vehicle, enteredKm, exitedKm, time}].
- Do not use for other pricing schemes (e.g. flat fees, per-axle, congestion zones) or other file formats unless the user says so.

## Steps
1. Read `input.json` in the working folder. If a required key is missing, a vehicle class has no rate, or a time is not HH:MM, stop and tell the user rather than guess.
2. For each journey compute, in integers:
   - `km = max(enteredKm, exitedKm) - min(enteredKm, exitedKm)` (0 if equal).
   - `base = km * ratePerKmCents[vehicle]`.
   - `base = max(base, minimumCents)` (a 0 km journey therefore pays the minimum). The minimum applies to base only.
   - Peak test: convert times to minutes `h*60+m`. Peak iff `from <= time < to` (the `to` instant is off-peak). If `from > to`, the window crosses midnight: peak iff `time >= from` or `time < to`.
   - `surcharge = ceil(base * peakPercent / 100)` if peak, else 0. Compute `N = base * peakPercent`, then `surcharge = (N + 99) div 100` (integer division, drop remainder). Any fraction of a cent rounds up; exact values stay exact.
   - `charge = base + surcharge` (cents).
3. Sort journeys by account name ascending in plain ASCII/byte order (uppercase before lowercase, digits before letters; do not ignore case), then by `time` ascending (earliest first). Compare times as minutes.
4. Write `tolls.csv` beside input.json:
   - Header exactly `ref,account,km,charge`, then one row per journey in that order, LF line endings, final newline.
   - `km` is the integer distance. `charge` is dollars with exactly two decimals, no sign: `floor(cents/100)` + `.` + two-digit `cents mod 100` (e.g. 419 -> `4.19`, 5 -> `0.05`, 200 -> `2.00`). No thousands separators.
   - If a ref or account contains a comma, quote or newline, wrap the field in double quotes and double inner quotes.
5. Write `accounts.json` beside input.json: a JSON array, one object per distinct account in the journeys: `{"account": string, "journeys": count, "totalCents": sum of that account's charge in cents}`. Numbers are integers. Order by `totalCents` descending; ties by account name ascending ASCII.
6. Re-check: row count equals journey count; each account's totalCents equals the sum of its CSV charges x 100; every journey was priced with its own vehicle's rate.

## Edge cases
- No journeys: write the CSV with only the header and `accounts.json` as `[]`.
- Unknown vehicle class: stop and report it; do not invent a rate.
- Account names are case-sensitive and compared exactly; do not trim or merge variants.
- Refs are unique and an account has no two journeys at the same time, so ordering needs no further tie-break.
- Work in a long list carefully: process journey by journey and keep a table of (ref, km, base, peak?, surcharge, charge) before sorting.

## Worked example
Van 14c/km, peak 07:00-09:30 at 30%, minimum 150. Van, posts 61 -> 38, 08:12: km 23, base 322, peak, surcharge ceil(9660/100)=ceil(96.6)=97 (N=9660, (9660+99) div 100 = 97), charge 419 -> `4.19`.
Car 9c/km, 12 km, same time: base 108 -> 150 (minimum), surcharge 45, charge 195 -> `1.95`.
Row: `R1,ACME,23,4.19`.
