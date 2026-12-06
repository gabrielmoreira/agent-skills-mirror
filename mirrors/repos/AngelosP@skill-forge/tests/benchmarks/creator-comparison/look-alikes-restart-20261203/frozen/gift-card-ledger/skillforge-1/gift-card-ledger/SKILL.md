---
name: gift-card-ledger
description: "Use this skill when the user wants to replay a day of gift card activity (loads and spends from the tills) against starting card balances and a card limit, producing end-of-day balances per card and a list of declined events. Fits requests like 'apply today's gift card events', 'reconcile gift card balances', 'which gift card loads or spends were declined'. Not for general accounting or non-gift-card ledgers."
---

# Gift card ledger replay

## When to use
Use when asked to replay gift card load/spend events in order against opening balances and a per-card limit. Do not use for other ledger or payment tasks.

## Inputs
Read `input.json` in the working folder:
- `limitCents`: maximum balance per card, in cents.
- `cards`: array of `{card, balanceCents}` — every issued card with its opening balance. `card` is an 8-digit string.
- `events`: array of `{seq, card, type, cents}` in till order. `type` is `"load"` or `"spend"`; `cents` is a positive whole number.

If `input.json` is missing or unreadable, stop and tell the user. Do not invent data.

## Steps
1. Build a balance table from `cards`, keyed by the card string, starting at `balanceCents`.
2. Process `events` one at a time in the listed order. NEVER sort events by `seq` or by card; list order is the order applied.
   - If `card` is not in the table: decline (record `seq`), change nothing, do not open a card. Match card strings exactly (keep leading zeros; compare as text).
   - `load`: let `new = balance + cents`. If `new <= limitCents`, set balance = `new`. Otherwise decline; balance unchanged (no partial top-up). `new == limitCents` is accepted.
   - `spend`: if `cents <= balance`, set balance = `balance - cents` (equal leaves 0). Otherwise decline; balance unchanged (no part payment).
   - Any other `type`, or `cents` not a positive whole number: decline, change nothing (defensive; not expected).
   - Record the `seq` of each declined event, in application order.
3. Work in integer cents throughout; convert only at output.
4. Write `card-balances.csv` beside `input.json`:
   - First line exactly `card,balance`.
   - One row per card in `cards` (including untouched ones), `card,<dollars>`.
   - Sort rows by card number ascending (all are 8 digits, so plain string order equals numeric order). Do not keep `cards` order.
   - `<dollars>` = `floor(c/100)` + `.` + two-digit `c mod 100` (zero-padded), no currency sign, no thousands separators. E.g. 12500 → `125.00`, 5 → `0.05`, 0 → `0.00`.
   - Each line ends with a newline.
5. Write `declined.json` beside `input.json`: a JSON array of declined `seq` values as numbers, in application order, e.g. `[3,7]`; `[]` if none.
6. Re-read both outputs and check: row count equals `cards` length, sort order, two decimals, every declined seq exists in events.

## Edge cases
- Duplicate card numbers in `cards`: keep one row per entry only if distinct; if duplicated, use the first occurrence's balance and mention it to the user.
- A card's balance may already exceed the limit at the start: leave as is; any load is then declined, spends work normally.
- Declined events never affect later events on the same card beyond leaving the balance unchanged.

## Worked example
`limitCents` 50000, card `00000001` balance 48000, events:
1. seq 1 load 2000 → 50000 ≤ limit, accepted (500.00)
2. seq 2 load 1 → 50001 > limit, declined
3. seq 3 spend 60000 → exceeds balance, declined
4. seq 4 load 100 for unknown card `99999999` → declined

Output: `card-balances.csv` row `00000001,500.00`; `declined.json` = `[2,3,4]`.

## Limits
No commands can be run; do the arithmetic by hand carefully, tracking each card's running balance step by step. For large inputs, work through events in chunks, noting the balance after each.
