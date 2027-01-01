# Worked example: 31 December at Company A

Invented company, customers and numbers. One founder in the UK, eight invoices, one bank export. The files are
`examples/invoices.csv` and `examples/payments.csv` in the repo.

## Ask

"I feel that people owe me money. Who, and what do I write?"

## Run

```text
$ python3 scripts/who_owes_me.py invoices.csv payments.csv --country uk --today 2026-12-31 --messages
8 invoices, 7 payments in, 1 line of money out left alone. Last payment in: 2026-12-29.
Counted to 2026-12-31.
CAREFUL: the bank export starts on 2026-11-20. INV-1041, INV-1044, INV-1045 are older: a payment before that day is not in it. Look there first.

LATE: 5,600.00 GBP on 3 invoices. Largest first:
  INV-1047  Company G  3,000.00 GBP  11 days late  ON HOLD, do not chase
      law adds: 10.62 GBP interest and a fixed 70 GBP (11.75% a year, 11 days)
  INV-1041  Company B Ltd  2,000.00 GBP  60 days late (400.00 of 2,400.00 came in)
      law adds: 38.63 GBP interest and a fixed 70 GBP (11.75% a year, 60 days)
  INV-1044  Company B Ltd  600.00 GBP  21 days late
      law adds: 4.06 GBP interest and a fixed 40 GBP (11.75% a year, 21 days)

PAID SHORT, maybe a bank or card fee. Ask once, or book it as a fee:
  INV-1043  Company D  37.50 GBP missing of 1,250.00

PAID TOO MUCH or twice. Tell them before they find out:
  INV-1046  Company F  350.00 GBP too much, 2 payments (payments.csv line 6, payments.csv line 7)

LOOK before you chase: the same amount came in, but no name or number fits:
  INV-1045  Company E  480.00 GBP  = payments.csv line 5, 2026-12-14
  Not in the LATE sum: 480.00 GBP on 1 invoice, until you know.

CARD AND PAYOUT SERVICES: 212.40 in 1 payment. Each is money of many sales less the fee, so none is matched to one invoice. Export the list of the service and give it as one more bank file: it says who paid.

Not due yet: 900.00 GBP on 1 invoice. Paid in full: 1.

--- Company B Ltd, message 4 last step ---
Subject: Final reminder: INV-1041, INV-1044

Hi [first name],

INV-1041: 2,000.00 GBP of 2,400.00 is still open, due 1 November 2026. 400.00 came in on 22 December 2026, thank you.
INV-1044: 600.00 GBP, due 10 December 2026

I have written several times and have no date from you. If the rest is not here by [day, 7 days from now], I
[pause the work / close the access] and take the next formal step. The law lets me add this for late payment
(INV-1041: 38.63 GBP interest and a fixed 70 GBP; INV-1044: 4.06 GBP interest and a fixed 40 GBP).

You can still stop this with one payment, or with two dates in writing.
```

## What the founder did not see

- Company B had paid 400 of 2,400. In the bank app it looked paid.
- Company F paid twice. One short note and a refund or a credit, before they notice.
- Company E: 480 arrived on 14 December with no name. The founder opened the bank line: it was them. No message.
- Company G is on hold because they complained. No message, although it is the largest sum.

## The sums

- Late: 3,000 + 2,000 + 600 = 5,600. Without the one on hold: 2,600, both from Company B.
- Interest on 2,000 for 60 days at 11.75 percent: 2,000 x 0.1175 / 365 x 60 = 38.63. Fixed sum for 1,000 to 9,999.99: 70.
- Interest on 600 for 21 days: 4.06. Fixed sum under 1,000: 40.

## Next

Company B gets message 4, because `asked` says 3. The founder sets a day, pauses the work and writes `asked` = 4. One
customer owes everything that can be chased, so the next order from Company B starts with a deposit.

## The bills, same evening

```text
$ python3 scripts/ledger_check.py references/ledger-template.csv --today 2026-01-10
Example email service: room left 18% | USAGE 82% of limit
Example design tool: room left unknown | RENEWS in 10 days (2026-01-20) | ANNUAL saves 108.00 a year | SEATS 1 unused
2 rows, 2 flagged
```

Three seats are paid and two people used the tool. Drop the seat first, then compare the yearly price for two:
(12 x 15 - 144) x 2 = 72 a year, not 108.

## Unit cost

Main unit: one report run. n = 2,140 runs, average $0.021, average 6.2 s, total $44.94. Last month $0.018 (n = 1,890).
Possible reason, not checked yet: longer model answers after the new report layout.
