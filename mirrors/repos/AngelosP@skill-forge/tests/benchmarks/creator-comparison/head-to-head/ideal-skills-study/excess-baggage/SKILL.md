---
name: excess-baggage
description: Works out excess baggage fees at an airline check-in desk (input.json with cabin allowances, extra-piece and overweight prices, and passengers with their bag weights) and writes excess-baggage.csv. Use when asked what passengers owe for extra or overweight checked bags.
---

# Excess baggage

Read `input.json` and write exactly one file beside it, `excess-baggage.csv`. Do not change `input.json` and do not leave any other files behind.

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

## Rules for one passenger

Look up the passenger's cabin in `allowances`: `pieces` and `kg`.

1. **Extra pieces:** the bags are in belt order. The first `pieces` bags are included; every later bag is an extra piece and costs `extraPieceCents`.
2. **Overweight, bag by bag:** check **every** bag, extra pieces too, against `kg` on its own. Never pool weight across bags.
   - At or under `kg`: nothing.
   - Over: `overweightCents` × number of started 5 kg steps over. 1–5 kg over = 1 step, 6–10 = 2, 11–15 = 3, and so on.
3. **Fee** = extra-piece charges + overweight charges.

## excess-baggage.csv

Header `booking,name,bags,fee`. Only passengers whose fee is more than 0. `bags` = how many bags they checked. `fee` in dollars with two decimals, no sign (10500 → `105.00`).

Order: fee largest first; equal fees by name in ascending ASCII order. If nobody owes anything, write only the header line.

## Steps

1. For each passenger list each bag: included or extra, kg over, steps.
2. Add up the fee in cents.
3. Drop passengers with fee 0, then order and write the file.
