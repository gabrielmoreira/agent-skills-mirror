---
name: loyalty-points
description: Totals a week of garden centre points-card purchases (input.json with purchases of {member, cents}) into loyalty-points.csv with the points each card holder earned. Use when asked to work out loyalty or points-card points from purchases.
---

# Loyalty points

Read `purchases` from `input.json` and write exactly one file beside it: `loyalty-points.csv`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **Per purchase, not per member total:** a purchase earns 1 point per **whole** dollar paid. Divide the cents by 100 and **drop** the remainder: 1299 → 12 and 4999 → 49. Never round to the nearest dollar.
2. **Double points:** a purchase of **5000 cents or more** (exactly 50.00 counts) earns double. Drop the remainder first, then double: 5099 → 50 → 100, not 101.
3. A member's points are the sum of their purchases' points.
4. **Every** member who appears is listed, even with 0 points.
5. **loyalty-points.csv:**
   - header `member,points`;
   - one row per member;
   - ordered by points, highest first. Members with equal points go in ASCII order of name, not in the order they first appear and not by who spent more.

## Check against the brief's example

Eve pays 1050 and 1099, so she gets 10 + 10 = 20. Dee pays 2075, which is 20. They tie, so Dee is listed before Eve, even though Eve spent more. Fay pays 7500, which is 75 doubled to 150. Gus pays 99, which is 0, and he is still listed.

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

Write down each purchase's points, add them up per member, then sort and write the file.
