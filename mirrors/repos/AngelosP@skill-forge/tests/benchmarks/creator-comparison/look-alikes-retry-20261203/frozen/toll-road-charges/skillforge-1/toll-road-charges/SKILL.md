---
name: toll-road-charges
description: "Use this skill when asked to bill business accounts for motorway toll road journeys: work out per-journey tolls from marker posts, vehicle class rates, a minimum charge and a peak-time surcharge, then produce a per-journey charges CSV and a per-account totals summary from an input.json of journeys. Not for general invoicing, tax, or fuel/mileage expense claims."
---

# Toll road charges

Compute toll charges for every journey in `input.json` and write `tolls.csv` and `accounts.json` next to it. You cannot run code, so do the arithmetic by hand, carefully, in whole integers.

## Inputs
Read `input.json` in the working folder:
- `ratePerKmCents`: `{car, van, lorry}` whole cents per km.
- `minimumCents`: whole cents.
- `peak`: `{from, to}` as 24-hour `HH:MM`.
- `peakPercent`: whole number.
- `journeys`: array of `{ref, account, vehicle, enteredKm, exitedKm, time}`.

If the file is missing or a journey has a vehicle with no rate, a missing field, or a non-integer value, do not guess: finish the other journeys only if the problem is isolated, and tell the user which refs were affected. Never invent rates.

## Rules (all arithmetic in integer cents)
For each journey:
1. `km = max(enteredKm, exitedKm) - min(enteredKm, exitedKm)` (never negative; 0 if equal).
2. `base = km * ratePerKmCents[vehicle]`.
3. `if base < minimumCents then base = minimumCents` (applies to base only; so km = 0 gives the minimum; equal to the minimum is unchanged).
4. `mins(t) = hours*60 + minutes`. `isPeak = mins(from) <= mins(time) AND mins(time) < mins(to)`. A time exactly equal to `peak.to` is off-peak. If `from > to` (window crosses midnight), use `mins(time) >= mins(from) OR mins(time) < mins(to)`.
5. `surcharge = isPeak ? ceil(base * peakPercent / 100) : 0`. Compute as `floor((base * peakPercent + 99) / 100)`: any fraction of a cent rounds up; an exact whole number stays. `peakPercent = 0` gives 0.
6. `chargeCents = base + surcharge` (surcharge uses the post-minimum base).
7. Dollar string: `floor(chargeCents/100)` + `.` + `chargeCents mod 100` padded to two digits (e.g. 419 -> `4.19`, 5 -> `0.05`, 200 -> `2.00`). No currency sign, no thousands separators.

Do not use floating point or round to nearest; do the multiplications and divisions exactly, and double-check each long product.

## Output 1: `tolls.csv`
- Header line exactly: `ref,account,km,charge`
- One row per journey: `ref,account,km,charge` (km is the integer distance from rule 1, charge the dollar string).
- Sort by `account` ascending in plain ASCII/byte order (uppercase before lowercase, digits before letters; not locale or case-insensitive), then by `time` earliest first (compare by `mins`). Times are unique within an account.
- LF line endings, trailing newline. If a field contains a comma, quote, or newline, wrap it in double quotes and double inner quotes; otherwise write it raw.

## Output 2: `accounts.json`
A JSON array, one object per distinct account that appears in journeys:
`{"account": "...", "journeys": <count>, "totalCents": <sum of chargeCents, integer>}`
Sort by `totalCents` descending, ties by `account` ascending ASCII. Indent 2 spaces, key order as shown. If there are no journeys, write `[]` and a CSV with only the header.

## Steps
1. Read `input.json`.
2. Make a working table: for each journey, record km, base (after minimum), isPeak, surcharge, chargeCents.
3. Re-verify every peak boundary comparison and every rounding.
4. Write `tolls.csv`, then sum per account and write `accounts.json`.
5. Re-read both files; check row count equals journey count, and that the sum of totalCents equals the sum of all chargeCents.

For worked checks and edge cases see [examples](references/examples.md).

## Worked example
Rates van 14, car 9; minimum 150; peak 07:00-09:30; 30%.
- van, posts 61 and 38, 08:12: km 23, base 322, peak, surcharge ceil(96.6)=97, charge 419 -> `4.19`.
- car, 12 km, 08:12: base 108 -> 150 (minimum), surcharge 45, charge 195 -> `1.95`.
- same car at 09:30: off-peak, charge 150 -> `1.50`.

## Reporting
Briefly tell the user the files written, the journey and account counts, and any assumptions (e.g. midnight-crossing peak) or skipped journeys.
