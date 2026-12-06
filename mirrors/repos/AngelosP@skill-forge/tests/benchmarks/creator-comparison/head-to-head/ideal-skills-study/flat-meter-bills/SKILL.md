---
name: flat-meter-bills
description: Bills each flat in a housing co-op for its electricity from meter readings (input.json with firstUnits, lowTenths, highTenths, standingPence and flats of {flat, previous, current, days}), writing flat-bills.csv and bill-summary.json. Use when asked to work out quarterly electricity bills for flats from their meter readings.
---

# Flat meter bills

Bill every flat in `input.json`. Write exactly two files beside it, `flat-bills.csv` and `bill-summary.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Units used** = `current − previous`. When `current` is **smaller** than `previous`, the five-digit meter rolled over: units = `current + 100000 − previous`. Never take the plain difference without its sign.
2. **A flat that used 0 units** is still billed (it pays the standing charge) and still listed.
3. **Energy cost in tenths of a penny:**
   - the first `firstUnits` units cost `lowTenths` each;
   - only the units **beyond** `firstUnits` cost `highTenths` each. A flat using exactly `firstUnits` units pays the low price for all of them.
4. **Round once:** add the two bands together in tenths, then divide by 10 to get pence and round to whole pence, with an exact half (a tenths total ending in 5) rounded **up**. Never round each band separately and never just drop the tenths.
5. **Bill (pence)** = rounded energy pence + `days × standingPence`.
6. **Order:** largest bill first. Flats with exactly the same bill go in ascending ASCII order of flat name, not input order.

## Output

`flat-bills.csv`: header `flat,units,bill`, one row per flat. `units` is a plain whole number with no leading zeros (`65`, not `00065`). `bill` is in pounds with exactly two decimals and no currency sign (3228 + 1560 = 4788p is `47.88`; 5000p is `50.00`).

`bill-summary.json`: an object with exactly the keys `flats` (number of flats billed), `units` (all flats' units added together) and `total_pence` (all bills added together, in whole pence).

## Worked example

firstUnits 100, lowTenths 245, highTenths 311, standingPence 52. Meter 99940 → 00065: 65 + 100000 − 99940 = 125 units. 100 × 245 + 25 × 311 = 24500 + 7775 = 32275 tenths → 3227.5p → 3228p. Standing 30 × 52 = 1560p. Bill 4788p = `47.88`.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each flat, write down units, low-band tenths, high-band tenths, their total, the rounded pence, the standing charge and the bill in pence.
2. Order the flats by bill, largest first, ties by flat name.
3. Write the CSV, then add up the flats, units and pence for the summary.
