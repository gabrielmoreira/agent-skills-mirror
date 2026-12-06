---
name: gift-card-ledger
description: Replay a day of gift card loads and spends from input.json (limitCents, cards, events) and write card-balances.csv and declined.json. Use whenever the user asks to replay, reconcile, or apply gift card events, balances, loads, spends, or declined transactions against a card limit, even if they don't name the files.
---

# Gift card ledger replay

You can't run code, so do the arithmetic by hand, carefully, in integer cents. Never use dollars or decimals until the final output step; decimals invite rounding slips.

## Steps

1. Read `input.json` in the working folder. Fields: `limitCents`, `cards` (`{card, balanceCents}`), `events` (`{seq, card, type, cents}`).
2. Build a working table: one line per card, card number (keep as a string, with leading zeros) and current balance in cents, starting from `balanceCents`. Write it out in your reasoning.
3. Process events strictly in the listed array order. Do NOT sort by seq; seq is just an identifier and may be out of order. For each event:
   - Card not in `cards` → declined, change nothing, never create a card.
   - `load`: new = balance + cents. If new <= limitCents, accept and set balance = new (exactly equal to the limit is fine). Otherwise decline; balance unchanged (no partial top-up).
   - `spend`: if cents <= balance, accept and subtract (exactly the balance gives 0). Otherwise decline; balance unchanged (no partial payment).
   - Any other type: decline (unlikely, but don't change a balance).
   - A decline never stops later events; each is judged against the current balance.
   - If a card starts above the limit, that doesn't matter: the same rules apply (a load is declined, a spend is judged on balance).
4. Keep a running log for each event: `seq, card, type, cents, balance before → after, accepted/declined`. For long inputs, work through in chunks of ~25 events and update the table after each chunk, re-checking the chunk's arithmetic. Append declined seqs to the declined list as you go, in the order applied.
5. Write `card-balances.csv` beside `input.json`:
   - First line: `card,balance`
   - One row per card in `cards` (all of them, including untouched ones; duplicates in `cards` are unlikely, if so keep one row per entry, sharing the same balance).
   - Sort rows by card number ascending. All numbers are 8 digits, so plain string order equals numeric order; compare digit by digit from the left.
   - balance = final cents formatted as dollars with exactly two decimals: cents ÷ 100, where the last two digits are the decimals. Examples: 12500 → `125.00`, 5 → `0.05`, 0 → `0.00`, 50000 → `500.00`, 1234567 → `12345.67`. No currency sign, no thousands separators, no quotes. Keep leading zeros in card numbers.
   - Use `\n` line endings; ending with a trailing newline is fine.
6. Write `declined.json` beside `input.json`: a JSON array of declined seq values as numbers (not strings), in application order, e.g. `[4, 9, 12]`; `[]` if none.
7. Final check: re-read both outputs. Row count equals number of cards; sorted; each balance has exactly two decimals; every balance is between 0 and the larger of limitCents and its starting balance; declined count matches your log. Then tell the user briefly what was written.

## Worked example

limitCents 50000, card holds 48000. Load 2000 → 50000 accepted (exactly the limit). Load 1 → 50001 > limit, declined. Spend 60000 > 50000, declined. Final `500.00`, with two declined seqs.
