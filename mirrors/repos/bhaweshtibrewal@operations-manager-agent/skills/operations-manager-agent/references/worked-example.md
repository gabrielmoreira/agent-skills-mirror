# Worked example: Company A finds what it pays for

Invented company, invented numbers. Company A is one founder and a freelance designer. The founder thinks they pay
for "three or four tools". The input is `examples/bank.csv` and `examples/receipts.csv` in the repo.

## 1. The run

`python3 -I scripts/find_subscriptions.py bank.csv --mail receipts.csv` prints:

```text
Read 123 charges, 2025-12-01 to 2026-12-30: 395 days
NOTE     bank.csv: took negative amounts as money out. If that is wrong, use --spend
REPEATS  EXAMPLE CLOUD: about 61.26 monthly, about 735.08 a year, 13 charges, next about 2027-01-01
REPEATS  EXAMPLE DESIGN: 59.00 monthly, 708.00 a year, 13 charges, next about 2027-01-09
REPEATS  EXAMPLE NOTES (1): 24.00 monthly, 288.00 a year, 13 charges, next about 2027-01-03
REPEATS  EXAMPLE NOTES (2): 24.00 monthly, 288.00 a year, 9 charges, next about 2027-01-17
RISE     EXAMPLE DESIGN: 45.00 to 59.00 on 2026-08-09, up 31%
TWICE    EXAMPLE NOTES: two charges run side by side. Two plans, or one login nobody uses?
STOPPED  EXAMPLE FORMS: last charge 2026-06-21. Cancelled, or a card that failed?
STOPPED  EXAMPLE MAIL: last charge 2026-11-12. Cancelled, or a card that failed?
ONCE     EXAMPLE DOMAIN: 36.00 on 2026-03-14. If it is a yearly plan it renews about 2027-03-14
ONCE     EXAMPLE SIGN: 288.00 on 2026-02-06. If it is a yearly plan it renews about 2027-02-06
NOT HERE video.example: 2 receipt email(s) and no charge in these files. Which card pays?
4 repeating, 2,019.08 a year at today's prices; 2 to check by hand
Not judged: 12 transfers, pay, rent, tax or cash lines and 1 shops used often
LEFT OUT 2 other single charges with nothing in the name that says plan. A yearly plan can hide there
```

## 2. What the founder did with it

| Line | Found | Decision | A year |
|---|---|---|---|
| TWICE Example Notes | the second login was made in April for a designer who left | cancel | 288.00 saved |
| RISE Example Design | 45 to 59, above the 20 percent rule | move to the 29 plan, no team features used | 360.00 saved |
| STOPPED Example Mail | the card expired, the newsletter tool still in use | pay today | keeps 150.00 |
| ONCE Example Sign | a yearly plan, renews 2027-02-06 | two contracts signed all year: cancel by 2027-01-30 | 288.00 saved |
| NOT HERE Example Video | on the founder's private card | move to the company card | known now |

Saved: 288 + 360 + 288 = 936.00 a year. The script found the lines. The invoice and the founder settled each one.

## 3. The next month

The four live rows, Example Mail and Example Sign are in `accounts.csv` with dates from the invoices.
`python3 -I scripts/renewals.py accounts.csv --days 45 --ics renewals.ics` puts each one in the calendar with an
alarm seven days before.

## 4. The decision note for one of them

```text
Renewal: Example Sign | yearly plan, 2027-02-06 | 288.00 last year
If nothing is done: it renews for a year. Two contracts were signed with it in 2026.
Options: keep / cancel by 2027-01-30. Recommend cancel: export the signed files first.
```
