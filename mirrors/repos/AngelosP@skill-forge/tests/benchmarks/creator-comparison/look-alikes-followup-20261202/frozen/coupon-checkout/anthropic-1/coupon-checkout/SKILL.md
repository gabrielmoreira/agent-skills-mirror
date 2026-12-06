---
name: coupon-checkout
description: Re-run a grocery store's daily coupon decisions from input.json (day, products, coupons, members, baskets) and write receipts.csv and rejected-coupons.json. Use whenever the task involves bogo, percent or amount coupons, member discounts, rejected coupon reasons (unknown, expired, not-best, below-minimum, used), or recomputing basket totals following a coupon handbook, even if the user doesn't name this skill. Works by hand-calculation only; no scripts needed.
---

# coupon-checkout

Recompute every basket of one day and write two files beside `input.json`. You cannot run code, so accuracy comes from following the fixed order below and checking every integer calculation twice. Work in whole cents throughout; convert to dollars only when writing output.

## Setup

1. Read `input.json`: `day`, `products` (sku -> dept, priceCents), `coupons` (by code), `members` (id -> "gold"/"basic"), `baskets`.
2. Keep a running set **redeemed** of amount-coupon codes (starts empty, persists across baskets, so process baskets strictly in the order given).
3. Work through baskets one at a time. Write your working for each basket into a scratch file (e.g. `work.md`) as you go, so long runs don't lose state, especially the redeemed set. Delete or ignore the scratch file at the end; only the two outputs matter.

## Per-basket procedure (do the steps in this order)

### Step 1: Subtotal and line amounts
For each line, `amount = priceCents * qty`. `subtotal` = sum of line amounts. Look prices and depts up by sku in `products`.

### Step 2: Classify each handed-over code (in handed-over order)
- Not in `coupons` -> reject **"unknown"**.
- `expiresDay < day` -> reject **"expired"**. (`expiresDay == day` is still valid.) Expired codes do nothing else; in particular an expired amount code is not redeemed.
- Otherwise it is valid and handled by its type below. Keep a list of rejections for this basket, but emit them later in handed-over order.

### Step 3: Bogo (valid bogo coupon, at most one)
For the line(s) with the coupon's sku: `free = floor(qty / 2)`; line amount becomes `price * (qty - free)`. (5 -> 2 free, 4 -> 2, 1 -> 0.) Do this first: all later steps use the reduced line amounts. A bogo is never rejected once valid, even if it frees nothing.

### Step 4: Percent coupons
For each valid percent coupon, compute its discount: for every line whose product dept equals the coupon's dept, `floor(lineAmount * percent / 100)` using the post-bogo line amount; sum over lines. Compute the multiplication exactly, then drop the fraction (floor per line, not on the sum).
- Pick the coupon with the largest discount. Ties: the code that is first in plain ASCII order (compare character by character; digits < uppercase < lowercase; a shorter code that is a prefix of another comes first).
- Every other valid percent coupon is rejected **"not-best"**, whatever order they were handed over in.
- Subtract the winner's discount from the basket amount. `afterPercent = sum of post-bogo line amounts - percent discount`.

### Step 5: Amount coupon (valid amount coupon, at most one)
Check in this order:
1. Code is in **redeemed** -> reject **"used"**.
2. `afterPercent < minSpendCents` -> reject **"below-minimum"** (exactly equal passes). Do NOT add it to redeemed; a later basket may still use it. The undiscounted subtotal is irrelevant to this test.
3. Otherwise apply: `afterAmount = afterPercent - amountCents`, add the code to **redeemed**, and note `usedAmount = true`.

If no amount coupon was applied, `afterAmount = afterPercent`.

### Step 6: Member discount
- `member` null, or not found in `members` -> none.
- "gold" -> `floor(afterAmount * 5 / 100)` off, regardless of amount coupon.
- "basic" -> the same 5% only if `usedAmount` is false (a rejected amount coupon does not count as used).
Then `total = afterAmount - memberDiscount`.

### Step 7: Result
`discount = subtotal - total`. Record the row.

## Output files

**receipts.csv** beside `input.json`: header `basket,subtotal,discount,total`, then one row per basket in input order. Money = cents/100 with exactly two decimals, no currency sign, no thousands separators (e.g. 2616 -> `26.16`, 5 -> `0.05`, 0 -> `0.00`). Write the basket value as it appears in input. No quoting or spaces.

**rejected-coupons.json** beside `input.json`: a JSON array of `{"basket": ..., "code": "...", "reason": "..."}`, one per rejected code, baskets in input order, and within a basket in the order the codes were handed over (not sorted, and not grouped by reason). Keep `basket` the same type as in input. Write `[]` if nothing was rejected.

## Accuracy checks
- Redo each multiplication and floor a second time; a one-cent slip is a wrong answer.
- Verify that `discount + total = subtotal` and that every code from every basket was either applied or listed once as rejected (bogo, the winning percent, and applied amount coupons are the only ones not listed).
- Confirm the row count equals the number of baskets, and the redeemed set was updated only by successful amount coupons.

## Worked example
Basic member, codes: percent 10% dairy, amount 500 / min 3000. Lines: 2 cheese at 1595 (3190, dairy), bread 245. Subtotal 3435. Percent: floor(3190*10/100)=319, afterPercent 3116 >= 3000, so amount applies: 2616. Amount coupon used and member is basic, so no 5%. Total 26.16, discount 8.19.
