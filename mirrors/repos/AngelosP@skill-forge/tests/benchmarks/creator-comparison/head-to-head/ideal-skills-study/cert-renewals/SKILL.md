---
name: cert-renewals
description: Reviews a TLS certificate inventory (input.json with today and certificates of {domain, expiresDay, autoRenew}) and writes renewals.csv of expired and soon-to-expire certificates plus renewal-counts.json. Use when asked which certificates are expired or need renewing.
---

# Certificate renewals

Check every certificate in `input.json`. Write exactly two files beside it, `renewals.csv` and `renewal-counts.json`. Do not change `input.json` and do not leave any other files behind.

## Rules

1. **One certificate per domain:** if a domain appears more than once, only the one with the **largest expiresDay** counts, wherever it sits in the list. The others are superseded and ignored completely.
2. **Days left** = expiresDay − today (can be negative).
3. **Expired:** days left ≤ 0. Expiring today (0) is already expired. Expired certificates are listed **even when autoRenew is true**.
4. **Renew:** days left 1 to 30, 30 included, **and autoRenew is false**. With autoRenew true, a non-expired certificate is never listed.
5. More than 30 days left → not listed.

## Output

`renewals.csv`: header `domain,days_left,status`; status is `expired` or `renew`. Rows by days_left **ascending** (most negative first); equal days_left → domain in ascending ASCII order.

`renewal-counts.json`: `{"expired": E, "renew": R}`, the row counts for each status (0 when none).

## How to work it out

You cannot run commands, scripts or programs. Work by hand in your own reasoning, and do not create helper or scratch files.

1. List the domains; for any repeated domain, cross out every certificate except the one with the largest expiresDay.
2. For each remaining certificate write days left, then apply rules 3–5.
3. Sort the listed rows, checking ties by domain name, then count each status.
