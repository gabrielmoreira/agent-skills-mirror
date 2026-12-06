---
name: excess-baggage
description: Compute airline check-in excess baggage fees (extra pieces plus overweight steps per bag) from an input.json containing allowances, extraPieceCents, overweightCents and passengers, and write excess-baggage.csv. Use whenever a task mentions excess baggage, baggage fees, checked bag allowances, overweight bags or extra pieces at check-in, even if no file names are given. Works by hand, with no code execution.
---

# Excess baggage fees

You cannot run code, so do the arithmetic carefully by hand, in whole cents, and write the CSV with the file-writing tool.

## Steps

1. Read `input.json` from the working folder. Fields: `allowances` (cabin -> `{pieces, kg}`), `extraPieceCents`, `overweightCents`, `passengers` (each `{booking, name, cabin, bags}`; `bags` is a list of whole-kg weights in belt order).
2. For each passenger, look up their cabin's `pieces` (P) and `kg` (L). Match the cabin string exactly as it appears in `allowances`.
3. Go through `bags` in the listed order (do not sort). For the bag at position i (1-based):
   - **Extra piece:** if i > P, add `extraPieceCents`. This applies to every bag after the first P. If P is 0, every bag is extra.
   - **Overweight:** over = weight − L. If over <= 0, add nothing. Otherwise steps = ceil(over / 5), so over 1–5 gives 1, 6–10 gives 2, 11–15 gives 3, 16–20 gives 4, and so on. Add steps × `overweightCents`.
   - These two charges are independent. An extra piece is also checked for weight against the same L. Never pool or carry spare weight between bags.
4. Passenger fee (cents) = sum of all charges. Write the working for each passenger as you go, one line per bag, then the total. This catches slips. Passengers with an empty `bags` list pay 0.
5. Keep only passengers with fee > 0.
6. Sort by fee in cents, largest first. Break ties by `name` in ascending ASCII order, which means byte order: all uppercase letters come before lowercase, and a space comes before letters (e.g. "Zed" < "adam", "Al Bo" < "Alan"). Do not use case-insensitive or locale ordering.
7. Write `excess-baggage.csv` in the same folder as `input.json`:
   - First line exactly: `booking,name,bags,fee`
   - One row per remaining passenger: `booking,name,bags,fee`
   - `bags` is the count of bags in the list (all of them, not only the extra ones).
   - `fee` is dollars with exactly two decimals, no currency sign, no thousands separators. Convert from cents: integer division by 100, then the remainder as two digits (e.g. 10500 -> `105.00`, 6505 -> `65.05`, 950 -> `9.50`, 5 -> `0.05`).
   - Use `\n` line endings and end the file with a trailing newline. If a field contains a comma, a quote or a newline, wrap it in double quotes and double any inner quotes; otherwise leave fields unquoted. Write the booking as it appears in the input (keep leading zeros, since it is text).
   - If nobody owes anything, the file contains only the header line.
8. Before finishing, recheck: row count, sort order, the two-decimal format, and that each fee matches your per-bag working.

## Worked example

Economy: 1 piece, 23 kg. extraPieceCents 6500, overweightCents 2000. Bags `[29, 12]`:
- bag 1: 29 − 23 = 6 over, 2 steps = 4000. It is an included piece.
- bag 2: extra piece 6500. 12 kg is under the limit, so no overweight.
- Total 10500 -> `105.00`.

Another: business 2 pieces, 32 kg, bags `[32, 40, 33, 50]`. Bag 1 = 0. Bag 2 is 8 over, 2 steps. Bag 3 is an extra piece plus 1 over, 1 step. Bag 4 is an extra piece plus 18 over, 4 steps. So the fee is 2 extra pieces + 7 steps.
