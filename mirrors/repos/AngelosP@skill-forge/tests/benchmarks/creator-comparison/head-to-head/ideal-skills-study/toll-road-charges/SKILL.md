---
name: toll-road-charges
description: Bills business accounts for toll road journeys (input.json with per-km rates by vehicle class, a minimum, a peak period and journeys) and writes tolls.csv and accounts.json. Use when asked to work out toll charges or account statements for motorway or toll road journeys.
---

# Toll road charges

Read `input.json` and write exactly two files beside it: `tolls.csv` and `accounts.json`. Do not change `input.json` and do not leave any other files behind.

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

## Rules for one journey

1. **km** = the larger marker post minus the smaller (`enteredKm` and `exitedKm` can be either way round).
2. **Base toll** = km × `ratePerKmCents[vehicle]`.
3. **Minimum:** if the base toll is less than `minimumCents`, the base toll becomes `minimumCents`. Do this before the surcharge.
4. **Peak:** the journey is peak when `time` is at or after `peak.from` and **before** `peak.to`. Exactly `peak.from` is peak; exactly `peak.to` is off-peak.
5. **Surcharge (peak only)** = base toll (after step 3) × `peakPercent` ÷ 100, **rounded up** to the next whole cent whenever there is any fraction (96.6 → 97, 96.1 → 97, 45.0 → 45).
6. **Charge** = base toll + surcharge.

## tolls.csv

Header `ref,account,km,charge`, one row per journey. `charge` is dollars with two decimals and no sign (419 cents → `4.19`).

Order: by account name in ascending ASCII order (capital letters before lower case, character by character); within an account, by time, earliest first.

## accounts.json

A JSON array, one object per account that has journeys: `{"account": ..., "journeys": <count>, "totalCents": <sum of its charges in cents>}`, in that key order.

Order: `totalCents` largest first; equal totals by account name, ascending ASCII.

## Steps

1. For each journey write down km, base, base after minimum, peak yes/no, surcharge, charge in cents.
2. Write `tolls.csv` in the order above.
3. Add up each account's charges and count its journeys; write `accounts.json`.
4. Re-check every journey whose time equals `peak.from` or `peak.to`, and every surcharge with a fraction.
