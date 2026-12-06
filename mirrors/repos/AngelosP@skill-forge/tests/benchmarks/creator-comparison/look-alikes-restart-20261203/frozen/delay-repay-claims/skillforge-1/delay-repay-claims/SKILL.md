---
name: delay-repay-claims
description: "Use this skill when a user wants rail delay-repay compensation worked out from a list of journeys (ticket, fare, due and actual times, cancelled services) and written to a payouts CSV such as delay-payouts.csv. Covers late arrivals, cancellations and refund percentages by delay band. Not for fare calculation or journey planning."
---

# Delay-repay claims

Compute compensation for late or cancelled rail journeys and write `delay-payouts.csv`.

## Inputs
`input.json` in the working folder:
`{"journeys": [{ticket, fare, departDue, departed, arriveDue, arrived}, ...]}`
- `fare`: dollars paid (number).
- Times: 24-hour `HH:MM`, same day.
- `departed` and `arrived` are `null` for a cancelled service.

If `input.json` is missing or has no `journeys` array, stop and tell the user. Do not invent data.

## Rules
For each journey, in input order:

1. **Cancelled**: if `arrived` is null (or `departed` is null), delay is the text `cancelled` and payout = 100% of fare.
2. Otherwise `minutes(t) = HH*60 + MM`, and
   `delay = minutes(arrived) - minutes(arriveDue)`.
   Use ARRIVAL delay only; departure times never affect the result.
3. Payout fraction from `delay` (whole minutes):
   - `delay < 15` (including zero and negative, i.e. early or on time): 0, **omit the row**
   - `15 <= delay <= 29`: 25% of fare
   - `30 <= delay <= 59`: 50% of fare
   - `delay >= 60`: 100% of fare
4. `payout = fare * fraction`, rounded half up to 2 decimals, always printed with exactly 2 decimals (`13.00`, `4.00`).

Bands are inclusive at the lower bound: 15 -> 25%, 29 -> 25%, 30 -> 50%, 59 -> 50%, 60 -> 100%.

## Output
Write `delay-payouts.csv` next to `input.json`:
- Header line exactly: `ticket,delay,payout`
- One line per paid journey, in input order: `ticket,delay,payout`
  - `delay` is an integer number of minutes, or `cancelled`.
  - No currency symbol, no quotes, no spaces, no blank trailing rows.
- If nobody qualifies, write only the header.
- Newline-terminated lines.

## Steps
1. Read `input.json`.
2. Work through each journey, writing the minute values and delay explicitly to avoid arithmetic slips (e.g. 10:05 = 605, 10:35 = 635).
3. Apply the rules and collect paid rows.
4. Write the CSV, then re-read it and check the header, row order, and 2-decimal payouts.

## Ambiguities
- Arrival earlier than due by more than 12 hours or other implausible data (e.g. a malformed time): skip that row's payout and mention it to the user; don't guess.
- Departed present but arrived null: treat as cancelled.

## Example
Journey `RT-2207`, fare 36, arriveDue 10:05, arrived 10:35: delay 30, 50% -> `RT-2207,30,18.00`.
Journey `RT-5310`, delay 14 -> omitted. Cancelled `RT-1096`, fare 13 -> `RT-1096,cancelled,13.00`.

Result:
```csv
ticket,delay,payout
RT-2207,30,18.00
RT-1096,cancelled,13.00
```
