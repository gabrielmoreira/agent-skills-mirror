---
name: toll-road-charges
description: Bill business accounts for motorway toll-road journeys from an input.json (ratePerKmCents, minimumCents, peak window, peakPercent, journeys with marker posts and gantry times). Produces tolls.csv (per-journey charges in dollars) and accounts.json (per-account totals in cents). Use whenever the task involves toll journeys, per-km vehicle class rates, a minimum toll, or a peak surcharge, even if the files are named slightly differently.
---

# Toll road charges

You cannot run code, so you do the arithmetic by hand, carefully, in whole integers. Money is kept in whole cents throughout. Never use decimals or floating point until the final dollar formatting. This avoids rounding errors, and the rounding rule below is defined on cents.

## Steps

1. Read `input.json` from the working folder. Note `ratePerKmCents` (keyed by vehicle class), `minimumCents`, `peak.from`, `peak.to`, `peakPercent`, and `journeys`.
2. For every journey, work out its row using the formulas below. Write the working out in a scratch list in your reasoning (one line per journey: ref, km, base, peak?, surcharge, charge) before writing any file.
3. Sort and write `tolls.csv`, then build and write `accounts.json`, both next to `input.json`.
4. Run the checks at the end.

## Per-journey formulas

- **km** = larger of enteredKm and exitedKm minus the smaller. Never negative. If equal, km = 0.
- **rate** = `ratePerKmCents[vehicle]`. Use the exact vehicle string of the journey as the key.
- **base** = km × rate (cents).
- **minimum**: if base < minimumCents, base becomes minimumCents. (Equal to the minimum stays unchanged. A 0 km journey therefore pays the minimum.) The minimum applies to the base only, never to the surcharge or the total.
- **peak test**: convert times to minutes since midnight (HH×60+MM). A journey is peak when `from <= time < to`. The time is the entry gantry time. Exactly `from` is peak, exactly `to` is off-peak. If from > to (window crosses midnight), peak is `time >= from` or `time < to`.
- **surcharge** (peak only, else 0) = ceil(base × peakPercent / 100), using the base after the minimum. Compute N = base × peakPercent, then surcharge = (N + 99) div 100 using integer division, i.e. if N is divisible by 100 it is exact, otherwise round up to the next cent. Do not round to nearest. Do not round the percentage amount before summing with base in any other way.
- **charge (cents)** = base + surcharge.

Worked check (from the brief): van 14c, 61→38 at 08:12, peak 07:00–09:30, 30%, min 150: km 23, base 322, N = 9660, surcharge 97, charge 419 → `4.19`. Car 9c, 12 km: base 108 → 150, N = 4500, surcharge 45, charge 195 → `1.95`.

## Dollar formatting

charge in dollars = cents ÷ 100 with exactly two decimals, no currency sign, no thousands separators. Build it as `floor(cents/100)` + `.` + the remainder padded to two digits. Examples: 5 → `0.05`, 100 → `1.00`, 419 → `4.19`, 12050 → `120.50`.

## tolls.csv

- First line exactly: `ref,account,km,charge`
- One row per journey: `ref,account,km,charge` where km is the integer distance. Nothing is dropped or merged.
- Order: by account name ascending in plain ASCII/byte order (case-sensitive: all uppercase letters sort before lowercase; digits before letters; a space before digits; so `Zed` comes before `alpha`). Do not use case-insensitive or "natural" ordering. Compare character by character; a shorter name that is a prefix of another comes first. Within one account, order by time earliest first (compare as minutes; times are unique within an account).
- Use `\n` line endings with a trailing newline. If a field contains a comma, quote, or newline, wrap it in double quotes and double any inner quotes; otherwise write fields bare. Keep ref and account text exactly as given in the input (no trimming or case changes).

## accounts.json

A JSON array with one object per distinct account that appears in journeys: `{"account": "...", "journeys": <count>, "totalCents": <sum of that account's charges in cents>}`. Both numbers are JSON integers. Compute totals from the integer cent charges, not from the dollar strings.

Order: totalCents descending; ties by account name ascending in ASCII order (same rule as above). Write valid JSON (double quotes, no trailing commas); indentation is free.

## Checks before finishing

- Row count in tolls.csv = number of journeys in input; sum of the `journeys` counts in accounts.json = the same number.
- Re-verify each peak-boundary journey (time equal to `from` or `to`) and each journey whose base was near the minimum.
- Recompute each account total a second time by a different grouping (e.g. add the dollar charges as cents again) and make sure it matches.
- Re-check that sorting used raw ASCII order, not case-insensitive order.
- If input has no journeys: write the header only to tolls.csv and `[]` to accounts.json.
- If a vehicle class has no rate in `ratePerKmCents`, do not guess; tell the user which journey is affected and leave it out of nothing silently — report it in your final message.

Finish with a brief message stating the files written and the number of journeys and accounts.
