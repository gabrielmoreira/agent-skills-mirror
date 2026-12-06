---
name: toll-road-charges
description: "Use this skill when you need to bill business accounts for journeys on a motorway toll road: work out per-journey tolls from kilometre marker posts, vehicle-class rates, a minimum charge and a peak-time surcharge, then produce a per-journey tolls.csv and a per-account accounts.json summary from input.json. Not for general invoicing, fuel or parking costs."
---

# Toll road charges

Compute each journey's toll from `input.json`, then write `tolls.csv` and `accounts.json` beside it. Do all arithmetic by hand in **whole cents (integers)**; never use decimals or floating point.

## Input (`input.json`)
- `ratePerKmCents`: `{car, van, lorry}` whole cents per km.
- `minimumCents`: minimum base toll.
- `peak`: `{from, to}` 24-hour `HH:MM`.
- `peakPercent`: whole number.
- `journeys`: array of `{ref, account, vehicle, enteredKm, exitedKm, time}`. Refs are unique; an account never has two journeys at the same time.

If `input.json` is missing or unreadable, stop and tell the user. Do not invent values.

## Per-journey formulas
Let `E = enteredKm`, `X = exitedKm`, `rate = ratePerKmCents[vehicle]`.

1. `km = max(E, X) - min(E, X)` (always >= 0; `E == X` gives 0).
2. `raw = km * rate`.
3. `base = max(raw, minimumCents)`. So km = 0 still pays `minimumCents`. The minimum applies to base only, never to the surcharge.
4. Convert times to minutes: `m = HH*60 + MM`. Peak iff `from <= m < to` (so exactly `peak.to` is off-peak, exactly `peak.from` is peak). If `from > to` the peak crosses midnight: peak iff `m >= from or m < to`. If `from == to` there is no peak.
5. `surcharge = ceil(base * peakPercent / 100)` if peak, else 0. Use integers: `surcharge = (base * peakPercent + 99) div 100` (integer division, truncating). Any fraction of a cent rounds up. `peakPercent = 0` gives 0.
6. `chargeCents = base + surcharge`.

Dollar text: `charge = (chargeCents div 100) + "." + two-digit(chargeCents mod 100)`, e.g. 419 -> `4.19`, 150 -> `1.50`, 5 -> `0.05`. No currency sign, no thousands separators.

## Steps
1. Read `input.json`. Check every journey's `vehicle` is a key of `ratePerKmCents`; if not, do not guess a rate: stop and report the ref and vehicle.
2. Compute `km`, `base`, `surcharge`, `chargeCents` for each journey using the formulas above. Re-check each multiplication; mistakes here are the main risk.
3. Sort journeys for the CSV: by `account` ascending in plain ASCII (code-point) order, so uppercase sorts before lowercase and `"A10"` before `"A2"`; then by `time` ascending (compare as minutes, earliest first).
4. Write `tolls.csv` (below).
5. For each distinct account: `journeys` = count, `totalCents` = sum of its `chargeCents`. Sort by `totalCents` descending, ties by account name ascending ASCII.
6. Write `accounts.json` (below).
7. Re-read both files and verify: row count equals journey count, every ref appears once, sum of all `totalCents` equals the sum of all charges, ordering is right.

## Output
`tolls.csv`, beside `input.json`:
- Header line exactly `ref,account,km,charge`, then one row per journey, `\n` line endings, trailing newline.
- `km` is the integer distance; `charge` is the dollar text.
- Write fields as-is; only if a value contains a comma, quote or newline, wrap it in double quotes and double any inner quotes.
- No journeys: header line only.

`accounts.json`, beside `input.json`: a JSON array (indent 2) of `{"account": string, "journeys": integer, "totalCents": integer}` with those keys in that order. No journeys: `[]`.

Write nothing else beside them.

## Worked example
Rates: van 14, car 9; minimum 150; peak 07:00-09:30; 30%.
- Van, 61 -> 38, 08:12: km 23, raw 322, base 322. Peak. Surcharge = (322*30+99) div 100 = 9759 div 100 = 97. Charge 419 -> `4.19`.
- Car, 12 km, 08:12: raw 108, base 150 (minimum). Surcharge = (150*30+99) div 100 = 45. Charge 195 -> `1.95`.
- Same car at 09:30: off-peak, charge 150 -> `1.50`.

## Ambiguity
- Do not ask questions; apply the rules above and mention any assumption in your final reply.
- Times are assumed zero-padded `HH:MM`; parse numerically regardless.
