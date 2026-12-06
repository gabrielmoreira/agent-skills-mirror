---
name: delay-repay-claims
description: Works out rail delay compensation (input.json with journeys of ticket, fare, timetabled and actual departure and arrival) and writes delay-payouts.csv. Use when asked what compensation rail passengers are owed for late or cancelled services.
---

# Delay repay claims

Read `input.json` and write exactly one file beside it, `delay-payouts.csv`. Do not change `input.json` and do not leave any other files behind.

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

## Rules

1. **Delay is measured at arrival:** delay = `arrived` − `arriveDue` in minutes. Ignore the departure times completely. An early arrival gives a negative delay.
2. **Payout bands** (each band includes its lower figure):
   - under 15 minutes: nothing;
   - 15 to 29: 25% of `fare`;
   - 30 to 59: 50% of `fare`;
   - 60 or more: 100% of `fare`.
3. **Cancelled** (`arrived` is null): payout is the full fare, and the delay column says `cancelled`.
4. Journeys that earn nothing are **left out**.

## delay-payouts.csv

Header `ticket,delay,payout`. `delay` is the arrival delay in minutes, or `cancelled`. `payout` in dollars with two decimals (25% of 20 → `5.00`, 25% of 13 → `3.25`).

Rows stay in the same order as the journeys in `input.json`.

## Steps

For each journey in order: work out the arrival delay (careful across the hour: 08:35 → 08:49 is 14), pick the band, compute the payout, and keep the row only if the payout is above 0.
