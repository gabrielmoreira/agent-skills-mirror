---
name: excess-baggage
description: Compute airline check-in excess baggage fees (extra pieces plus overweight steps per bag) from an input.json containing allowances, extraPieceCents, overweightCents and passengers, and write excess-baggage.csv. Use whenever the task involves baggage allowances, excess/overweight bag fees, or an input.json with cabins, bags and passengers, even if the skill is not named.
---

# Excess baggage fees

You can only read and write files, so do all arithmetic by hand, carefully, in integer cents. Show your working in your reasoning for every passenger; do not skip passengers.

## Steps

1. Read `input.json` from the working folder. Note `allowances` (cabin -> `{pieces, kg}`), `extraPieceCents`, `overweightCents`, `passengers`.
2. For each passenger, compute the fee in cents (below).
3. Drop passengers whose fee is 0.
4. Sort, format, and write `excess-baggage.csv` next to `input.json`.
5. Re-read the file once and check it against the checklist at the end.

## Fee for one passenger

Look up the passenger's `cabin` in `allowances` (exact key match) to get `pieces` (P) and `kg` (L). Let `bags` be the weights in belt order, N = number of bags.

- **Extra pieces**: `max(0, N - P)`, each costing `extraPieceCents`. The first P bags in listed order are the included ones; the rest are extra. Which bags are extra does not change the piece charge, but every bag still gets the weight check below.
- **Overweight, per bag, independently**: for each bag of weight w, if `w <= L` the charge is 0. Otherwise `over = w - L` and `steps = ceil(over / 5)`, i.e. `(over + 4) // 5` with integer division. Charge = `steps * overweightCents`. Check: over 1–5 → 1 step, 6–10 → 2, 11–15 → 3, exactly 5 → 1, exactly 10 → 2.
- Never pool or net weight across bags: a light bag does not offset a heavy one. Extra-piece bags are weighed against the same L, so a heavy extra bag pays both the piece charge and its overweight steps.
- **Fee** = extra-piece charge + sum of all bag overweight charges.

Edge cases: a passenger with no bags has fee 0 (omit). If P is 0, every bag is an extra piece. Use integer arithmetic only; never round.

Worked example: economy P=1, L=23, extra 6500, step 2000. Bags [29, 12]: 29 is 6 over → 2 steps = 4000; 12 is fine for weight; N-P = 1 extra → 6500. Fee 10500 cents = 105.00.

## Output

File `excess-baggage.csv`, in the same folder as `input.json`, first line exactly `booking,name,bags,fee`.

- One row per passenger with fee > 0: `booking,name,bags,fee`.
- `bags` = N, the count of bags (not total weight).
- `fee` = cents converted to dollars with exactly two decimals, no currency sign, no thousands separator: `cents // 100`, a dot, then `cents % 100` zero-padded to two digits (e.g. 10500 → `105.00`, 6505 → `65.05`, 500 → `5.00`).
- Sort by fee descending (compare the integer cents), ties by `name` ascending in ASCII/byte order: all uppercase letters sort before all lowercase letters, and a space sorts before letters (so `Zed` comes before `adam`, and `Li Wei` before `Lin`). Names are unique so the order is fully determined.
- Copy `booking` and `name` exactly as in the input. If a value contains a comma, double quote, or newline, wrap it in double quotes and double any inner quotes; otherwise leave unquoted.
- Use one row per line, newline-terminated. If nobody owes anything, the file contains only the header line.

## Checklist before finishing

- Every passenger was processed, including those late in the list.
- Each bag was compared with its own cabin limit; step count uses ceiling, not rounding.
- Zero-fee passengers are absent.
- Rows are in the right order and fees have two decimals.
- File is named `excess-baggage.csv` and sits beside `input.json`.
