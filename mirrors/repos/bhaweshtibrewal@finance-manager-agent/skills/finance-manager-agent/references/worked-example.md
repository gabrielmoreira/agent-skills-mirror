# Worked example: January at Company A

Invented company, invented numbers. It shows one month from discovery to close.

## Discovery

- Card statement: 11 recurring charges. 9 were in the ledger. 2 were not: a screen recording tool ($12) and a form
  builder ($29).
- Invoice senders: one more, a domain registrar (annual, renews in March).
- Connected apps on the company login: 14. Three had no ledger row. Two were free. One was a paid trial ending on
  the 18th.

Six new rows added as "owner to read".

## Ledger check

```text
$ python3 scripts/ledger_check.py ledger.csv --today 2026-01-10
email service: room left 18% | USAGE 82% of limit
database: room left 40% | ok
design tool: room left unknown | RENEWS in 10 days (2026-01-20) | ANNUAL saves 108.00 a year | SEATS 1 unused
form builder: room left unknown | STALE no read date
...
17 rows, 6 flagged
```

## Warnings sent

```text
WARNING email service: at 82% (4,100 against 5,000 a month). Source account page, checked 2026-01-10.
If nothing changes: the quota runs out around the 13th (projection from the trend, not a measurement).
```

Seat audit and annual note to the head of finance: design tool, 3 paid seats, 2 active, $15 a seat. Annual billing
saves $36 a seat, $108 a year across the 3 seats. Decision is theirs.

## Unit cost

Main unit: one report run. n = 2,140 runs, average $0.021, average 6.2 s, total $44.94. Last month $0.018 (n = 1,890).
Possible reason, not checked yet: longer model answers after the new report layout.

## Close

All bills filed with receipts showing tax. Currency recorded on every paid row. Unknowns still open: the form
builder plan (owner to read). Renewing within two months: design tool (20 Jan), domain (March).
