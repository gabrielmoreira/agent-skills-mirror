---
name: toll-road-charges
description: Bill business accounts for motorway toll journeys from an input.json (ratePerKmCents, minimumCents, peak window, peakPercent, journeys). Produces tolls.csv (ref,account,km,charge) and accounts.json (per-account journeys and totalCents). Use whenever asked to compute toll charges, toll bills, peak surcharges or per-account toll totals from such a file, even if the files are not named exactly so. Works by hand-calculation only; no scripts needed.
---

# Toll road charges

You cannot run code, so you compute by hand. Money errors come from rounding and ordering, so work in **whole cents with integers only** and never use decimals until the final dollar formatting.

## 1. Read input.json
Fields: `ratePerKmCents` {car, van, lorry}, `minimumCents`, `peak` {from, to}, `peakPercent`, `journeys` [{ref, account, vehicle, enteredKm, exitedKm, time}].
Use the values in the file, not any numbers from this document's examples. Output files go in the same folder as input.json.

## 2. Per-journey calculation (do each journey in a written working table)
1. **km** = max(enteredKm, exitedKm) − min(enteredKm, exitedKm). Always non-negative; may be 0.
2. **base** = km × rate for the journey's vehicle class.
3. **Minimum**: if base < minimumCents, base = minimumCents (so a 0 km journey pays the minimum). Equal to the minimum is unchanged.
4. **Peak?** Convert times to minutes since midnight (HH×60+MM) and compare numerically. Peak iff time ≥ peak.from AND time < peak.to. A time exactly equal to peak.to is off-peak; exactly peak.from is peak. (If from > to, the window crosses midnight: peak iff time ≥ from OR time < to.)
5. **Surcharge** (peak only, else 0) = ceiling(base × peakPercent / 100), computed as integer: `(base × peakPercent + 99) ÷ 100`, dropping the remainder. Any leftover fraction of a cent rounds UP; an exact result stays as is. The surcharge uses the base after the minimum. Never round the final charge any other way.
6. **charge cents** = base + surcharge.

Check against the worked example: van 14¢, 23 km → 322; peak 30% → 322×30=9660, +99=9759, ÷100 = 97 → 419 cents = 4.19. Car 9¢ × 12 = 108 → minimum 150; 150×30=4500 → 45 → 195 = 1.95.

## 3. tolls.csv
- Header exactly: `ref,account,km,charge`
- One row per journey, columns: ref, account, km (integer distance), charge.
- charge = cents ÷ 100 with exactly two decimals, no currency sign: 195 → `1.95`, 5 → `0.05`, 400 → `4.00`, 12 → `0.12`, 100000 → `1000.00` (no thousands separators). Produce it from the integer: dollars = cents ÷ 100 (whole part), remainder padded to two digits.
- Sort: account name ascending by plain ASCII/byte order (every uppercase letter sorts before every lowercase letter; digits before letters; space before digits; so "Zeta" < "alpha"; do not ignore case). Within an account, by time earliest first (compare as minutes). Account names are exact strings: do not trim or case-fold, so "acme" and "Acme" are different accounts.
- If a field contains a comma, double quote or newline, wrap it in double quotes and double any inner quotes. Otherwise no quoting. Use a newline after each row.

## 4. accounts.json
A JSON array with one object per distinct account: `{"account": ..., "journeys": <count>, "totalCents": <sum of that account's charge cents>}`. totalCents is an integer sum of the integer charges (not of rounded dollars). Sort by totalCents descending; ties by account name ascending ASCII (same rule as above). Write valid JSON (numbers unquoted, strings escaped). If journeys is empty, write `[]` and a tolls.csv containing only the header.

## 5. Verify before finishing
- Row count of tolls.csv equals the number of journeys; every ref appears once.
- Sum of all charges in tolls.csv per account equals that account's totalCents (re-add in cents).
- Recheck every journey that sits near a boundary: base exactly at minimum, time exactly at peak.from / peak.to, 0 km, surcharge with a fractional cent.
- Re-read each output file after writing it to confirm the header, formatting and ordering.
- For large inputs, work in the table one journey at a time and re-verify the multiplications; do not estimate.
