---
name: cert-renewals
description: "Use this skill when a user wants to review a TLS/SSL certificate inventory and find which certificates are expired or need renewing soon, for example \"which certs need action\", \"list expiring certificates\", or \"build a renewal report\" from a list of domains with expiry days and auto-renew flags. Not for issuing certificates or checking live servers."
---

# Certificate renewal review

Turn a certificate inventory into a list of certificates needing action, plus counts.

## Inputs
Read `input.json` in the working folder:
`{"today": <whole day number>, "certificates": [{"domain": str, "expiresDay": int, "autoRenew": bool}, ...]}`

If `input.json` is missing or `today`/`certificates` is absent, stop and tell the user; do not guess values. If `certificates` is empty, produce header-only CSV and zero counts.

## Steps
1. Group certificates by `domain` (exact match; names are already lower case).
2. Per domain keep only the certificate with the largest `expiresDay`. Drop all others, wherever they appear. (Two certificates of one domain never share an expiresDay.) Judge `autoRenew` using only the kept certificate, never a superseded one.
3. For each kept certificate compute `days_left = expiresDay - today` (integer; may be negative).
4. Classify:
   - `days_left <= 0` → status `expired` (listed regardless of autoRenew; 0 is expired).
   - `1 <= days_left <= 30` → status `renew`, listed only if `autoRenew` is false; if true, omit.
   - `days_left > 30` → omit.
5. Sort the listed rows by `days_left` ascending numerically (-10 before -2 before 0 before 5; compare as numbers, not text). Ties: ascending ASCII order of `domain` (compare character codes: `-` (45) < `.` (46) < digits < letters; a prefix sorts before its longer string).
6. Write `renewals.csv` beside `input.json`:
   - First line exactly `domain,days_left,status`
   - One line per row: `domain,days_left,status`, e.g. `shop.example.net,0,expired`; days_left as a plain integer with `-` for negatives, no spaces, no quotes.
   - Newline after each line; no blank lines.
7. Write `renewal-counts.json` beside `input.json`: an object with exactly the keys `expired` and `renew`, each the number of CSV rows with that status (0 if none), e.g. `{"expired": 2, "renew": 1}`.
8. Re-check: row count equals expired + renew; no domain appears twice; order is correct; no row has days_left > 30; no `renew` row has autoRenew true.

## Worked example
today = 400:
- shop.example.net, expires 400, autoRenew false → 0 days, expired
- api.example.net, expires 430, autoRenew false → 30 days, renew
- api2.example.net, expires 430, autoRenew true → omitted
- mail.example.net, expires 405 and 520 → only 520 counts, 120 days, omitted
- old.example.net, expires 390, autoRenew true → -10, expired

renewals.csv:
```
domain,days_left,status
old.example.net,-10,expired
shop.example.net,0,expired
api.example.net,30,renew
```
renewal-counts.json: `{"expired": 2, "renew": 1}`

## Edge cases
- A superseded older certificate that is expired is not listed if a newer one exists for the domain.
- A newer certificate with autoRenew true and 1–30 days left means the domain is omitted, even if an older one was expired.
- Process large inventories carefully: work through the list in order, record each domain's max expiresDay first, then classify.
