# Worked example: "I have 18,400, that is a year and a half"

Invented founder, invented numbers. The file is `examples/plan.csv` in the repo.

```text
$ python3 scripts/cash_out.py plan.csv
18,400 in the bank on 2026-12-31, 7 lines in the plan.

THE MONEY IS GONE ON Tuesday 2027-09-28, in 271 days.
  Decide by 2027-06-30: 90 days before is a rule of thumb, because new money is slow.
  The usual sum (cash divided by a normal month of today, 962) says 19.1 months. The calendar says 8.9.

CASH AT THE END OF EACH MONTH: Jan 13,330  Feb 12,454  Mar 10,515  Apr 9,809  May 7,680  Jun 5,624  Jul 3,636  Aug
  1,713  Sep -150  Oct -1,955  Nov -3,708  Dec -5,410  ...

IF ONE THING GOES WRONG:
  client Company B stops in 30 days   2027-07-28, 209 days
  half as many new customers          2027-08-28, 240 days
  every cost is 10% higher            2027-08-28, 240 days
  everybody pays you 30 days later    2027-09-05, 248 days
  twice as many leave                 2027-09-05, 248 days

WHAT ONE CHANGE BUYS, most days first. You know which of these you can do:
  stop my own pay                     lasts all 24 months
  stop freelance designer             +304 days
  Pro plan: price 20% higher          +61 days
  stop tools and hosting              +61 days
  stop insurance                      +30 days
  Pro plan: get paid within 7 days    +17 days

PRO PLAN: of 29.00 you keep 24.95 for each customer a month, after the fee and the cost.
  You never hit zero from 12 new customers a month. The plan says 6.
  With 6 new and 6% leaving a month, it stops growing at 100 customers.
```

## What the founder heard

- The founder had divided 18,400 by the 962 that a normal month costs: 19 months. The calendar says 28 September, not quite 9.
  Three lines make the difference: 4,100 income tax in January, 1,150 insurance in March and a client whose contract ends in
  April and brings 1,500 a month.
- If that client stops now, the day is 28 July. This is the largest risk and it is one email.
- Of the changes on the list, two are possible: the designer (900 a month) and the price for new customers. Pay stays.

## Check one month by hand

January: 18,400 less pay 2,200, tools 310, designer 900 and tax 4,100, plus the client's 1,500 is 12,390. December's 38 customers arrive on the 15th: 38 x (29 x 0.95 -
0.50) = 1,027.90. January's 41.72 customers (38 less 6 percent, plus 6) cost 2.10 each: 87.61. Together 13,330.

## Decision sent

```text
Decision needed: the designer, 900 a month. With this cost the money ends on 28 September.
(a) ★ Half the hours from February | 450 a month | the day moves to 28 December 2027.
(b) Stop from February | 0 a month | the day moves to 28 May 2028.
(c) Go on | 900 a month | the day stays 28 September 2027.
Risk of ★: new pages take twice as long.
Source: bank balance and bills read on 31 December. New customers are planning.
```

Each option is one more run with that line of the plan changed.

The founder answered "(a)", wrote to Company B about going on after April and put 30 June in the calendar as the day to
decide again.

## A second example: Company B before opening sign-up

Invented company, invented numbers. It shows one run from inputs to the decision sent to the owner.

### Ask

"We open public sign-up in 10 days. What could it cost us, how long does our cash last and what must we decide?"

### Cost exposure check (short)

| Provider | Limit that matters | Usage now | Capacity before the limit |
|---|---|---|---|
| Email | 20,000 a month included, then $1.10 per 1,000 | 6,000 | about 10,000 exports (measured, n = 30) |
| Model calls | daily spend cap $60 set in the account | $38 a day | about 1.6 times today's load |
| Database | 8 GB on the current plan | 6.9 GB | about 3 weeks at today's growth (planning) |

Safeguards live: rate limit on the API, cap of 20 exports per free account. Not live: bot check on sign-up.

Risk line: sign-ups are bounded only by the rate limit. A script making 1 account a minute uses the email quota in
about 10 days (worst case).

### Unit economics and runway

From `unit-economics-and-runway.md`: cost per active account $1.85, paid plan margin 89.7 percent, net burn $5,250,
runway 16 months (all measured except the plan split).

### Scenarios

Base 268, slow 225, fast 354 paying accounts in month 6 (planning). At slow growth runway stays about 16 months.

### Decision sent

```text
Decision needed: database plan. 6.9 of 8 GB used today. At current growth it is full in about 3 weeks.
(a) ★ Move to the next tier now: $25 a month more; 32 GB; no downtime.
(b) Archive events older than 90 days: $0; frees about 2 GB; one engineer-day.
(c) Hold off | $0 | writes fail when the disk fills, about 3 weeks out.
Risk of ★: adds $300 a year of fixed cost.
Source: provider pricing page and usage page, both read today.
```

The owner answered "(a)". The answer and date went into the finance folder. The bot check gap went to the CTO as a
one-line risk.
