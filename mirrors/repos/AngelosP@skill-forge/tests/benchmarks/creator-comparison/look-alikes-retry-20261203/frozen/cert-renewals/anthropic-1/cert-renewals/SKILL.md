---
name: cert-renewals
description: Review a TLS certificate inventory (input.json with today and a certificates array of domain, expiresDay, autoRenew) and write renewals.csv and renewal-counts.json listing certificates that are expired or need renewing. Use whenever the user asks to check certificate expiry, find certificates needing renewal, or triage a TLS/SSL certificate inventory, even if they don't name the files.
---

# Certificate renewals

You cannot run code, so do this by careful manual work: read the file, write out intermediate tables in your reasoning, and write the two output files by hand. Arithmetic slips are the main risk, so check each subtraction twice.

## Input
`input.json` in the working folder: `today` (whole day number) and `certificates`, an array of `{domain, expiresDay, autoRenew}`. Read it with the Read tool. If the file is long, read all of it, in chunks if needed; missing rows silently produce wrong output.

## Steps

1. **Pick one certificate per domain.** Group entries by domain (exact string match; names are already lower case). Keep only the entry with the largest `expiresDay` in each group. Duplicates can be anywhere in the list, not just adjacent, so scan the whole list for each domain. Discard the others entirely; a superseded certificate is never listed, even if it is expired. Expiry days never tie within a domain.
   Tip: first write a list of the distinct domains, then for each one write all its expiresDay values and mark the max.

2. **Compute `days_left` = expiresDay − today** for each kept certificate. It can be negative.

3. **Classify:**
   - `days_left <= 0` → status `expired`, listed regardless of autoRenew (0 counts as expired).
   - `1 <= days_left <= 30` → status `renew`, listed only if autoRenew is false. If autoRenew is true, omit it.
   - `days_left > 30` → omit.
   Note that autoRenew is checked only for the renew band; an expired cert with autoRenew true is still listed as expired. Be careful that autoRenew is a JSON boolean; treat only `true` as true.

4. **Sort** the listed rows by `days_left` ascending (most negative first, numerically, not as text). Break ties by domain in ascending ASCII order (compare character by character; `-` (45) < `.` (46) < digits < lowercase letters, so `a-b.com` sorts before `a.com`, and a shorter string sorts before a longer one it prefixes).

5. **Write `renewals.csv`** next to input.json (same folder):
   ```
   domain,days_left,status
   old.example.net,-12,expired
   api.example.net,30,renew
   ```
   Header exactly `domain,days_left,status`, one row per listed certificate, plain integers (no `+`, no decimals), no spaces, no quotes. If nothing is listed, the file contains only the header line.

6. **Write `renewal-counts.json`** next to input.json: exactly the keys `expired` and `renew`, integer counts of rows with each status, 0 if none:
   ```
   {"expired": 2, "renew": 5}
   ```

7. **Verify before finishing:** the number of CSV rows equals expired + renew; rows are in order; no domain appears twice; every row's days_left matches expiresDay − today; no row has days_left > 30; no `renew` row has autoRenew true.

## Worked example
today = 400. shop.example.net expires 400 → 0 → expired. api.example.net expires 430 → 30 → renew if autoRenew false, omitted if true. mail.example.net appears with 405 and 520 → only 520 counts → 120 left → omitted (the 405 entry must not be listed as renew).
