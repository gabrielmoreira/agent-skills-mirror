---
name: gift-card-ledger
description: Replay a day of gift card load/spend events from input.json (limitCents, cards, events) and write card-balances.csv and declined.json. Use whenever the user asks to replay, reconcile, apply or settle gift card activity, card balances, loads and spends, or a card ledger with a balance cap, even if they don't name the files. Works by hand-calculation only, with no scripts.
---

# Gift card ledger replay

You can only read and write files, so you do the arithmetic yourself. Be methodical: one slip in one event changes a balance and possibly every later decision for that card.

## Input (`input.json`, in the working folder)
- `limitCents`: maximum balance of any card, in cents.
- `cards`: `[{card, balanceCents}]`, every issued card with its opening balance.
- `events`: `[{seq, card, type, cents}]`, in the order the tills sent them. `type` is `"load"` or `"spend"`; `cents` is a positive integer.

Read the whole file first. Card numbers are strings; treat them as text (keep leading zeros, never convert to numbers).

## Procedure

1. **Set up the ledger.** List each card with its opening balance in cents. Work in integer cents throughout; convert to dollars only when writing the CSV.
2. **Apply events strictly in the order listed in the `events` array.** Do not sort by `seq` or by card; `seq` is only an identifier. For each event:
   - Card not in `cards` (exact string match): declined, nothing changes, no card is created.
   - `load`: new = balance + cents. If new <= limitCents, accept and set balance = new (exactly the limit is fine). Otherwise decline; balance unchanged (do not top up to the limit).
   - `spend`: if cents <= balance, accept and subtract (spending exactly the balance leaves 0). Otherwise decline; balance unchanged (no partial payment).
   - Any other `type`: decline it (unexpected, but safest not to change anything).
   - Record the `seq` of every declined event, in the order applied.
3. **Use the current balance each time.** An earlier accepted or declined event on the same card affects later ones. A card's decisions depend only on its own events, so for long inputs you may process card by card, but then you must still list declined seqs in the original events order (see step 5).
4. **Double-check.** For each card, re-add: opening + accepted loads - accepted spends should equal the final balance, and the final balance must lie between 0 and limitCents (unless the opening balance itself was above the limit, in which case just apply the rules as written). Recount that every event was either accepted or declined exactly once.
5. **Write the outputs beside `input.json`.**

### `card-balances.csv`
- First line exactly: `card,balance`
- One row per entry in `cards` (including cards with no events), no extras (never add unknown cards from events).
- Sort rows by card number ascending. The numbers are 8-digit strings, so compare character by character from the left (e.g. `00012345` before `10000000`). Do not keep the order from `cards`.
- Balance = final cents in dollars with exactly two decimals, no currency sign, no thousands separators. Convert by integer division by 100: dollars = cents ÷ 100 (whole part), remainder = cents mod 100 padded to two digits. Examples: 12500 -> `125.00`, 5 -> `0.05`, 0 -> `0.00`, 100 -> `1.00`, 1234567 -> `12345.67`.
- Card numbers are written as-is (leading zeros kept, no quotes). Use `\n` line endings and a trailing newline.
- If `cards` has a duplicate card number, keep one row per distinct card using the first listing's opening balance (this should not happen).

### `declined.json`
- A JSON array of the declined events' `seq` values as numbers (not strings), in the order the events were applied, e.g. `[3,7,12]`. Use `[]` if nothing was declined.

## Worked example
limitCents 50000, card holding 48000 cents (480.00):
- load 2000 -> 50000, accepted (exactly the limit).
- load 1 -> 50001 > limit, declined.
- spend 60000 > 50000, declined.
Final balance 500.00; the two declined seqs are listed.

## Final check
Reread both files you wrote: header correct, row count equals `cards` length, sorted, every balance has two decimals, and declined seqs are numbers in event order.
