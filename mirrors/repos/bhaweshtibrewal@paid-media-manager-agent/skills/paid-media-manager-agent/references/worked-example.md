# Worked examples (invented)

## One person, 500 a month

Nadia sells a booking set-up for dog groomers. A customer leaves her 300 and 1 lead in 5 buys. The Keyword Planner shows
2.10 to 6.40 a click. Her page turned 8 of 200 visitors into leads last month: 4 in 100. She wants to test 36 creatives.

```text
python3 scripts/budget_fit.py --budget 500 --cpc 2.10-6.40 --profit 300 --close 20 --rate 4 --things 36
```

- A lead may cost 60. At 2.10 a click it costs 52.50. At 6.40 it costs 160 and she loses 312 a month.
- Verdict: only with a cap. Maximum bid 2.40.
- 36 creatives need 6,480. Her 500 can judge 2. She runs two ads: "no-shows" and "phone always ringing".
- Stop line, written down before the start: 180 spent on an ad with no lead.

After 190 the "phone" ad has no lead: stopped. The "no-shows" ad has 5 leads for 290, so 58 each. The money moves there.
She did not wait for the month to end and did not raise the budget.

## A larger account

An invented company sells scheduling software to small clinics. It runs social prospecting and search. Every number
below is invented. The owner set the minimum to judge at 10 qualified leads.

**Topic list (locked first).** Three buyer problems: no-shows eat the day, the front desk is always on the phone,
weekend bookings are lost.

**Grid.** One market, three topics, two angles (cost of waiting, simple comparison), two copy versions, three formats
(banner, short video, ad text): 36 cells, each with an asset code.

**Ledger read, same 28 days for every cell.**

| Topic | Leads | On target | Qualified | Converted | Verdict |
|---|---|---|---|---|---|
| No-shows | 64 | 41 | 18 | 4 | keep, new angle next round |
| Phone always ringing | 52 | 20 | 7 | 1 | not enough data |
| Weekend bookings | 90 | 22 | 11 | 0 | hold, check sales follow-up |

The weekend topic had the most leads but no conversion. Leads alone would have picked it.

**Targeting summary.** Interests and keywords use the clinic staff's own words ("appointment reminders", "front desk")
and never the product's name. Each parameter lists the operator's live read and its date.

**Hand-off.** Grid, verdicts, one new angle for the no-shows topic, two image briefs for the Generative Image Director
Agent and a ranked change list for the operators.
