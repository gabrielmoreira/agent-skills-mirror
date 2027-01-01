# Worked example (invented)

A founder alone sells a booking tool to fitness studios. Everything is invented except the rules in `clocks.csv`.

## Monday, 2 November, 9:00

Seven requests are open after the weekend. The agent read four weeks of mail and filled `scripts/tickets.csv`: 27 rows with
ids, no names.

```text
$ python3 scripts/due.py scripts/tickets.csv --now "2026-11-02T09:00"
27 tickets read, 7 deadlines open, 0 late. Now: Mon 2 Nov 09:00

TODAY  T-124  question, first reply by Mon 2 Nov 17:20: say when you will write again. [your own promise]
TODAY  T-125  data-request, first reply by Mon 2 Nov 18:00: say when you will write again. [your own promise]
TODAY  T-126  blocked, first reply by Mon 2 Nov 18:00: say when you will write again. [your own promise]
SOON   T-127  unsubscribe, done by Tue 3 Nov: no more marketing mail to them. [15 USC 7704(a)(4)]
SOON   T-123  card-dispute, done by Wed 4 Nov: send your evidence. 7 is the shortest. The date in your dashboard wins. [...]
SOON   T-122  data-request, done by Thu 5 Nov: do it or write why not. [...] [GDPR Art. 12(3)]
LATER  T-125  data-request, done by Mon 30 Nov: ... Where do they live? This is the shortest clock.

PROMISE  22 first replies. Half came within 1.0 working hours (5.3 hours on the clock)
  4 working hours  kept 18 of 22
  1 working day    kept 21 of 22
  Put this on your contact page: "We answer within 1 working day." You kept it 19 times in 20 or better

BACKLOG  7 open: 1 under a day, 2 of 1 to 3 days, 4 older
  Last 28 days: 27 came in, 20 were solved. The pile grew by 7
```

## What she had not seen

- **T-122** got a friendly answer on 6 October and fell off the list. The deletion itself is due this Thursday.
- **T-127** looked like noise two weeks ago. Ten business days end tomorrow.
- **T-123** came at 3:12 on a Wednesday from the payment provider. Her dashboard says 9 November, so she writes that date in.
- Her site said "We answer within 4 hours". She kept that 18 times in 22. It now says one working day.

## The three drafts for today

**T-125:** "I have your request to delete your account from Saturday. I will do it by Friday, 6 November. Which country do you
live in? I ask because the rules differ. Please answer from the address you signed up with."

**T-126:** "I can see why that stops you. I am looking at it now and write to you again by 12:00 today."

**T-124:** the calendar answer from the bank, with the help page it came from.

She changes one word and sends all three herself. Six of the open seven are new this month and four ask about calendar sync:
that page gets rewritten before anything else.
