---
name: delay-repay-claims
description: Compute rail delay-repay compensation from input.json (journeys with ticket, fare, departDue, departed, arriveDue, arrived) and write delay-payouts.csv beside it. Use whenever a task involves rail delays, cancelled services, passenger compensation or payouts, or a delay-payouts.csv file, even if the rules are not spelled out.
---

# Delay-repay claims

Work by hand (no code can be run). Read `input.json`, then write `delay-payouts.csv` in the same folder.

## Rules (derived from the worked examples)

1. **Cancelled**: `departed` or `arrived` is null. Delay column is the word `cancelled`; payout is 100% of fare.
2. **Otherwise delay = arrival delay only**: minutes of `arrived` minus `arriveDue`. Departure lateness is ignored (a train leaving 18 min late but arriving 14 late earns nothing; leaving on time but arriving 59 late earns a payout).
   Convert each time to minutes since midnight (HH*60+MM) and subtract. All times are the same day.
3. **Payout tiers by delay minutes**:
   - under 15: no claim, omit the journey from the CSV entirely (this includes early or on-time arrivals, negative delays)
   - 15 to 29: 25% of fare
   - 30 to 59: 50% of fare
   - 60 or more: 100% of fare
   Boundaries are inclusive at the lower end (15 → 25%, 30 → 50%, 60 → 100%; 29 → 25%, 59 → 50%).

## Output format

- First line always: `ticket,delay,payout` (write only this line if nobody qualifies).
- One row per qualifying journey, in the same order as the input.
- `delay`: whole minutes as an integer (no unit), or `cancelled`.
- `payout`: dollars with exactly two decimals, no currency symbol (e.g. `18.00`, `3.25`). Compute fare × percentage exactly; if a third decimal arises, round half up to the cent.
- No quotes, no spaces, no blank lines; end with a newline.

## Procedure

1. Read input.json.
2. For each journey, in order, decide cancelled / delay / tier as above. Do the arithmetic explicitly for each (e.g. 10:35 = 635, 10:05 = 605, delay 30).
3. Write the CSV.
4. Recheck each row: tier boundaries, 2-decimal payouts, skipped journeys really under 15 minutes.

## Check against an example

RT-3325: due 13:00 (780), arrived 13:29 (809) → delay 29 → 25% of 16 = `4.00` → row `RT-3325,29,4.00`.
RT-6604 arrived 5 min early → no row.
