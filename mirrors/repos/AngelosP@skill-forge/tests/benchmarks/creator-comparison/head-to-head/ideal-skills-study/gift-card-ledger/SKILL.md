---
name: gift-card-ledger
description: Replays a day of gift card loads and spends (input.json with limitCents, cards and events) into card-balances.csv with each card's closing balance and declined.json with the seq numbers of declined events. Use when asked to work out gift card or stored-value card balances from till activity.
---

# Gift card ledger

Replay the events in `input.json`. Write exactly two files beside it: `card-balances.csv` and `declined.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. Start every card in `cards` at its `balanceCents`. Apply the events one at a time, **in the order listed**. Each decision uses the balance left by the events before it.
2. **Unknown card:** an event whose `card` is not in `cards` is declined and changes nothing. Never open a new card for it.
3. **Load:** add the cents when the new balance is **at most** `limitCents`. Reaching exactly the limit is fine. If the new balance would go above the limit, decline the whole load: add nothing, and do not top the card up to the limit.
4. **Spend:** take the cents off when the balance covers it in full. Spending exactly the balance leaves 0. If the spend is larger than the balance, decline it whole: take nothing off, and do not use the balance as part payment.
5. **card-balances.csv:**
   - header `card,balance`, then one row for **every** card in `cards`, including untouched ones;
   - the balance is in dollars with two decimals and no sign (12500 cents → `125.00`, 0 → `0.00`);
   - rows sorted by card number, smallest first, not in the order `cards` lists them. Card numbers are all 8 digits, so comparing them as text gives the same order.
6. **declined.json:** a JSON array of the declined events' `seq` values, written as numbers, in the order the events were applied (not sorted). Write `[]` when there are none.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. Write down each card's starting balance.
2. Go through the events top to bottom. For each one, note the card, its balance before, and whether the event is accepted or declined. Update the balance only when the event is accepted.
3. Write the closing balances in card-number order, then the declined seqs in event order.
