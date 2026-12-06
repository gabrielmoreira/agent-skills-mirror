---
name: sitter-tokens
description: Updates a babysitting co-op's token balances from the week's sits (input.json with members of {name, balance} and sits of {sitter, family, start, end}) and writes token-balances.csv. Use when asked to work out members' token balances in a babysitting co-op after their sits.
---

# Babysitting co-op tokens

Update every member's balance from `input.json`. Write exactly one file beside it, `token-balances.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Length** of a sit = `end − start` in minutes (times are 24-hour HH:MM on the same evening).
2. **Sit tokens** = one token per **started** half hour: minutes ÷ 30, rounded **up** (30 → 1, 70 → 3, 100 → 4, 180 → 6).
3. **Late extra:** a sit whose `end` is **after 22:00** earns the sitter **one extra token**. Ending at exactly 22:00 earns no extra.
4. The **sitter** gains sit tokens + any late extra. The **family** loses only the sit tokens; the late extra comes from the co-op, not from the family.
5. Start from each member's `balance` and apply every sit. Balances can go below 0.
6. **Order:** highest balance first. Equal balances keep the sequence of the `members` list (not name order).

## Output

`token-balances.csv`: header `member,balance`, one row per member.

## Worked example

Members Rhys 4, Ada 8, Mona 3, Kurt 5. Ada sits Kurt 18:00–19:10 (70 min, 3): Ada 11, Kurt 2. Rhys sits Mona 20:30–22:10 (100 min, 4, plus 1 late): Rhys 9, Mona −1. Mona sits Ada 17:00–20:00 (6): Mona 5, Ada 5. Rows: Rhys 9, Ada 5, Mona 5, Kurt 2.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. For each sit, write its minutes, sit tokens and whether it ends after 22:00.
2. Keep a running balance per member.
3. Order by balance, ties in members-list sequence, and write the file.
