---
name: toll-road-charges
description: Bill business accounts for motorway toll-road journeys from an input.json (ratePerKmCents per vehicle class, minimumCents, peak window, peakPercent, journeys with enteredKm/exitedKm/time). Produces tolls.csv and accounts.json beside input.json. Use whenever asked to compute toll charges, peak surcharges, per-account toll totals or toll billing from such a file, even if the skill isn't named.
---

# Toll road charges

You cannot run code, so do the arithmetic by hand, carefully, in whole integers. Work in **cents** throughout and convert to dollars only when writing the CSV. Avoid decimals and floating point; they cause off-by-one-cent errors.

## 1. Read input.json
Fields: `ratePerKmCents` {car, van, lorry}, `minimumCents`, `peak` {from, to}, `peakPercent`, `journeys` [{ref, account, vehicle, enteredKm, exitedKm, time}].

## 2. Compute each journey (write the working down per journey)
1. `km = max(enteredKm, exitedKm) - min(enteredKm, exitedKm)` (direction doesn't matter; may be 0).
2. `base = km × ratePerKmCents[vehicle]`.
3. If `base < minimumCents`, set `base = minimumCents`. (Equal to the minimum stays unchanged.) The minimum applies only here, never to the final charge.
4. Peak test on `time` (HH:MM, convert to minutes = HH×60+MM): peak if `from <= time < to`. Exactly `to` is off-peak; exactly `from` is peak. (If from is later than to, the window wraps midnight: peak if `time >= from` or `time < to`.)
5. If peak: `surcharge = ceil(base × peakPercent / 100)`. Compute as integer: `P = base × peakPercent`; `surcharge = P div 100`, plus 1 if `P mod 100 != 0`. Otherwise `surcharge = 0`. The surcharge is based on the base AFTER the minimum.
6. `chargeCents = base + surcharge`.

Check against the example: van 14c, 23 km → 322; 322×30 = 9660 → 96.6 → 97; charge 419 → `4.19`. Car 9c, 12 km → 108 → raised to 150; 150×30 = 4500 → 45; 195 → `1.95`.

## 3. tolls.csv (beside input.json)
- First line exactly: `ref,account,km,charge`
- One row per journey: `ref,account,km,charge`. `km` is the distance from step 2.1 (integer). `charge` = chargeCents/100 with exactly two decimals, no currency sign (419 → `4.19`, 500 → `5.00`, 95 → `0.95`, 5 → `0.05`). Build it as `chargeCents div 100`, a dot, then `chargeCents mod 100` padded to two digits.
- If a field contains a comma, quote, or newline, wrap it in double quotes and double inner quotes; otherwise write it plain.
- Sort: by `account` in ascending ASCII/byte order (case-sensitive: all uppercase letters sort before lowercase; digits before letters; e.g. "Zed" < "acme", "ACME10" < "ACME9"). Within an account, by `time` earliest first (compare as minutes; zero-padded HH:MM also sorts correctly as text). Times are unique within an account.
- Use `\n` line endings, trailing newline at end.

## 4. accounts.json (beside input.json)
JSON array, one object per distinct account that appears in journeys: `{"account": name, "journeys": count, "totalCents": sum of that account's chargeCents}`. `totalCents` and `journeys` are JSON integers (not strings, no decimals). Sort by `totalCents` descending; ties by account name ascending ASCII (same rules as above). Pretty-print with 2-space indentation.

## 5. Verify before finishing
- Row count in tolls.csv equals the number of journeys; every ref appears once.
- Sum of all csv charges equals the sum of all totalCents, and per-account journey counts add to the total.
- Recheck any journey whose base was near the minimum, whose time was at or near the peak boundaries, or whose surcharge had a fractional part.
- If journeys is empty: tolls.csv holds just the header and accounts.json is `[]`.
- Don't modify input.json. Treat account names exactly as given (no trimming or case changes).
