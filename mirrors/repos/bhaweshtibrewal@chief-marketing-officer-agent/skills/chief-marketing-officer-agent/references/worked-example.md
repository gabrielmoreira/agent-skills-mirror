# Worked examples (invented)

## One founder, five hours a week

Klinikpilot is a booking tool for small clinics. One founder, five hours a week for marketing, 150 to spend once. The company
and all numbers are invented. The log is in the repo's `examples/` folder.

**Day 1. The scores.** From `channel-anchors.md`:

| Channel | Buyers there | Cost | Speed | Show it today | Total |
|---|---|---|---|---|---|
| Answers in two forums | 3 | 3 | 3 | 3 | 12 |
| Newsletter ad | 3 | 1 | 3 | 3 | 10 |
| Clinic software directory | 2 | 3 | 2 | 3 | 10 |
| LinkedIn posts | 1 | 3 | 2 | 3 | out: a 1 on "are the buyers there" |

She needs 3 sign-ups from 100 visits. The stop line for the ad, written down before it ran: under 3 in 100 after 200 visits,
no second slot. She posts on LinkedIn anyway. It is her time.

**Week 3. The log goes in.**

```text
$ python3 scripts/week_plan.py log.csv --hours 5 --need 3
3 weeks, 2026-11-02 to 2026-11-16: 14 hours, 11 sign-ups

KEEP  Answers in two forums: 4.3% of visits sign up and you need 3.0%. 0.9 hours for one sign-up.
WAIT  Clinic software directory: 34 of the 100 visits a first answer needs. Weeks left at this pace: 2. 1.5 hours for one sign-up.
SLOW  LinkedIn posts: 8 visits a week. A first answer needs 100 visits, that is 11 more weeks. 4.5 hours for one sign-up.
STOP  Newsletter ad: 8 sign-ups were due from 250 visits and 2 came. Bad luck alone does that less than 1 time in 20. 0.8 hours for one sign-up.

NEXT WEEK, 5 hours
  0.5 h  write down this week's numbers
  3 h  Answers in two forums (keep)
  1.5 h  Clinic software directory (test)

SLOW is normal for your own articles in search. Keep them only as a choice, not as this month's plan.

This reads visits and sign-ups. It does not know who paid: look at that once a month.
```

**What changed.** The ad looked best: 0.8 hours for one sign-up, against 0.9 for the forums. But it cost 150 and only 2 of 250
visitors signed up, so a second slot was cancelled. LinkedIn took 4.5 hours for one sign-up and would need 10 more weeks to
give an answer. Those hours go to the forums.

**The one thing to check this week.** The forum answers link to the start page. A page that repeats the forum's question comes
first, before any new channel.

## A firm of 25 people

A 25-person company sells scheduling software to clinics. The owner asks for next quarter's marketing plan. Every
number below is invented.

## 1. State check

Product public: yes. Live: booking, reminders. Not ready: payments (no public mention). Open decision: price change.

## 2. Outcomes

1. 120 qualified sign-ups (baseline 70).
2. Named by AI assistants in 8 of 20 buyer questions (baseline 4).
3. Three customer stories published (baseline 0, no target on reads yet).

## 3. Channels

The scoring table puts directory listings (10) and a clinic newsletter (8) first. Paid search scores 7 and waits.
Newsletter test: budget 400, stop line "3 weeks or fewer than 5 sign-ups".

## 4. Plan lines (two of nine)

| Task | Owner | Done when | Waits on |
|---|---|---|---|
| Comparison page against the old way (spreadsheets) | Head of Content Agent | live, reviewed SHIP | facts from product marketing |
| Customer story 1 | Customer Story Writer via Head of Content | customer approved in writing | owner's yes to contact |

## 5. Review

The comparison page draft says "payments built in". Check 2 fails (not true today). Verdict: FIX, change 1: cut the
payments line.

## 6. Monthly report

Sign-ups 31 of 120 at month 1. AI table: named in 5 of 20. Newsletter test stopped at its line (2 sign-ups).
