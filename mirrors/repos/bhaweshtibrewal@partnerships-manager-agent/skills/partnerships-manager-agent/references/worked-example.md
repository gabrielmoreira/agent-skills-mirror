# Worked example: Company A and its first partner

Invented company, invented numbers. Company A sells booking software to small dental practices for 49 a month. One founder, 60
customers, 3 of them left last month, so 5%. After hosting, payment fees and support 80% of the price is left. A customer from
ads costs 120.

## 1. An offer arrives

An agency writes: "We take your licences at 50% and bill the clients ourselves. You do the support." With their clients asking all
questions to the founder, the margin on those customers is 45%.

```text
$ python3 scripts/partner_deal.py --price 49 --margin 45% --churn 5% --discount 50%
Customers leaving each month: 5%. Still there after 12 months: 54%
  one customer leaves you   312.23 in 24 months before the partner
  the partner gets          346.93 (111.1% of it)
  you keep                  -34.69
DO NOT SIGN: each customer costs you more than it brings
```

The founder does not sign. The agency does nothing for its half, so the discount has to stay under what is left of the price.

## 2. The counter-offer

The agency gets 30% of what each client pays in the first 12 months, answers the first questions itself and Company A bills. Ten
clients a year is what the agency says. No tracking tool: a promotion code. Eight hours of set-up at 50 are 400.

```text
$ python3 scripts/partner_deal.py --price 49 --margin 80% --churn 5% --commission 30% --months 12 --setup 400 --customers 10 --own-cost 120
Customers leaving each month: 5%. Still there after 12 months: 54%
  one customer leaves you   555.08 in 24 months before the partner
  the partner gets          135.13 (24.3% of it)
  you keep                  419.95
  you lose money above      no rate in this time
  dearer than your own way  above 26.6% commission (a customer costs you 120.00 today)
  first-year fixed cost     400.00: covered by 1 customer(s) who stay as long as the others
  10 customer(s)              3,799.46 for you. With half of them and twice as many leaving: 876.24
  stop point                fewer than 2 paying customer(s) after 90 days: end it (a quarter of what you expect, a rule of thumb)
The sum holds
```

30% is a little dearer than a customer from ads (the line is 26.6%). The founder takes it: the agency also does the set-up, which
ads do not. That is a decision, and it is written down as one.

## 3. What went out

The first message and the one page of terms from `references/partner-deal.md`, with 30%, 12 months, 90 days, 31 days and 50 filled
in. Both are drafts until the founder sends them. The stop point is in the calendar: day 90, fewer than 2 paying customers.

## 4. Listings, rechecked the same day

```text
$ python3 scripts/listing_recheck.py register.csv --out recheck-2026-02-10.csv
4 listings checked, 2 not proven live
```

| Directory | State | Proof |
|---|---|---|
| Directory One | live | page 200, 2026-02-10T09:12:04Z |
| Directory Two | missing | page 404, 2026-02-10T09:12:05Z |
| Registry Three | live | API 200, name found, 2026-02-10T09:12:05Z |
| Store Four | unverified (blocked) | page 403, 2026-02-10T09:12:06Z |

Store Four stays unverified until a person opens it. Directory Two gets its own yes: form update, free. Its rules page says that
listings need a working install link, and Company A's moved last month. That is the likely cause, the directory gave none.
