# Worked example: "activation fell to 31 percent"

Invented company with about 40 sign-ups a week, invented rows. The file is `examples/signups.csv` in the repo.

## Monday, one week against the week before

```text
$ python3 scripts/why_it_moved.py signups.csv --date signed_up --done activated_on --within 7 --id id --asof 2026-12-27
39 rows from 2026-12-14 to 2026-12-20 against 31 from 2026-12-07 to 2026-12-13.
  41 rows younger than 7 days left out: they had no time yet

1. IS THE DATA WHOLE? No. Look at this before you believe any number below:
  Wed 2026-12-09: 0 rows, usually about 7 on that weekday

2. HOW MANY: 31 -> 39 (+26%). CANNOT TELL. Chance alone gives a gap like this 40 times in 100.
  Your last 8 periods were between 31 and 46: this one is inside that.

3. HOW MANY OF THEM ACTIVATED ON: 12 of 31 (39%) -> 12 of 39 (31%). CANNOT TELL.
  The real change is somewhere between -29 and +14 points.
  A change of this size shows from about 576 rows in each period. You have 31. Your file has room for more: run again
  with --days 35.

4. WHERE: the move of -7.9 points, split. Looked at 2 columns, 5 groups. As the move itself may be chance, so may
  this.
  by source               before         now   points   = mix  + rate
    friend                4 of 6     2 of 12    -11.7    +0.8   -12.5  too few to say
    post                  1 of 5      3 of 9     +2.1    -0.6    +2.6  too few to say
    search               7 of 20     7 of 18     +1.7    -0.4    +2.2  too few to say
  by device               before         now   points   = mix  + rate
    computer            11 of 20    10 of 23     -7.9    -0.8    -7.1  too few to say
    phone                1 of 11     2 of 16     -0.0    -1.3    +1.3  too few to say
  mix = there are more or fewer of them now. rate = they do it more or less often.
  READ: nothing to act on yet. Do not change the product because of this table.
```

The founder wanted to rewrite the welcome email that day, because "friends" fell from 4 of 6 to 2 of 12. The answer was:
nothing to act on. First look at Wednesday 9 December.

## The hole

Nobody signed up on a day that usually brings 7. The form had been broken by a small release and nobody saw it. That is
the first real finding: a check that sends an alert when no sign-up comes in for 24 hours.

## Four weeks against four weeks

```text
$ (the same command) --days 28
139 rows from 2026-11-23 to 2026-12-20 against 169 from 2026-10-26 to 2026-11-22.
  41 rows younger than 7 days left out: they had no time yet

1. IS THE DATA WHOLE? No. Look at this before you believe any number below:
  Wed 2026-12-09: 0 rows, usually about 7 on that weekday

2. HOW MANY: 169 -> 139 (-18%). CANNOT TELL. Chance alone gives a gap like this 10 times in 100.

3. HOW MANY OF THEM ACTIVATED ON: 76 of 169 (45%) -> 46 of 139 (33%). MOVED.
  The real change is somewhere between -22 and -1 points.

4. WHERE: the move of -11.9 points, split. Looked at 2 columns, 5 groups.
  by device               before         now   points   = mix  + rate
    phone               30 of 64     7 of 59    -14.5    -0.4   -14.1
    computer           46 of 105    39 of 80     +2.6    -0.3    +3.0
  by source               before         now   points   = mix  + rate
    friend              35 of 65    13 of 39     -7.3    -0.5    -6.8
    search              35 of 83    24 of 75     -5.3    -0.1    -5.2
    post                 6 of 21     9 of 25     +0.8    -0.4    +1.1  too few to say
  mix = there are more or fewer of them now. rate = they do it more or less often.
  READ: it sits in device = phone. Do it yourself as such a person today and look at what changed there.
  It was found by looking at 5 groups, so check it before you build anything.
```

Now it is a real fall and it is not about friends. On a phone it went from 30 of 64 to 7 of 59, on a computer it did not
fall. The two parts add up: -14.5 + 2.6 = -11.9 points. The founder opened the first screen on a phone: the button was
under the keyboard since the release of 23 November.

## What was not said

Not "the release caused it". It fell on phones after the release and the button could not be reached. After the fix the
same command, run again in four weeks, says if it came back.

## A second example: the weekly report of a larger team at Company B

Invented company, invented numbers. From definitions to hand-off.

### Definitions and schema

`docs/metrics.md` defines activation as "share of accounts created in the week that send a first invoice within 3
days". Schema check: `accounts.created_at` and `events.occurred_at` are both UTC timestamps.

### Queries

```text
$ python3 scripts/sql_guard.py sql/activation.sql sql/cohort.sql
sql/activation.sql: read-only
sql/cohort.sql: read-only
```

Run on the read replica inside a read-only transaction with a 30 second timeout. Outputs saved beside each file.

### Report (short)

```
Excluded: 14 accounts per the exclusions list (2026-05-06) · Period: 2026-05-04 to 2026-05-10

| Metric | This week | Last week | Observed or derived | Source |
| New accounts | 380 | 322 | observed | sql/activation.out.txt |
| Activation | 41% (156/380) | 46% (148/322) | derived | sql/activation.out.txt |
| Retention, week 4 | 28% | 29% | derived | sql/cohort.out.txt |
| Core action count | 5,912 | 5,604 | observed | sql/core.out.txt |
| Accounts on the annual plan | <5 | <5 | observed | billing export |
```

### Fall breakdown

Activation fell 5 points. By source: paid search grew from 58 to 125 new accounts (18 percent to 33 percent of all)
with activation of 22 percent (28/125). Paid search accounts for about 4 of the 5 points. Other sources: 50 percent
(128/255) against 51 percent last week.

### What moved since the last version

Last week's activation was first reported as 47 percent. Five test accounts, all activated, were added to the
exclusions list on 2026-05-06 and last week was re-run: from 153/327 to 148/322, 46 percent.

### Reconciliation

```
invoice_sent events vs invoices table (week): 5,912 vs 5,912. Gap 0. Explained: yes
```

### Hand-off

Report, the fall breakdown and the reconciliation line went to the product analyst. No interpretation added.
