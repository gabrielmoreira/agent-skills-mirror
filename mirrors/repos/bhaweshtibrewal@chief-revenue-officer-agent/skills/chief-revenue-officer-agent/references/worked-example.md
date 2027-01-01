# Worked example (invented)

A founder with no sales team sells a reporting tool to small agencies. The CRM is a new spreadsheet. Every number below
is invented.

## 3 April: the first list

Eleven agencies are in `scripts/accounts.csv`. The founder wants to start with AG-06, the only name everybody knows.

```text
$ python3 scripts/first_accounts.py scripts/accounts.csv --today 2026-04-03 --words "monthly report, spreadsheet"
WRITE TO THESE THIS WEEK (3 of 10 places)
  1. AG-01  12 points: came to you, opened a second office 14 days ago, has the problem, can pay alone
  2. AG-02  10 points: hired a first analyst 9 days ago, has the problem, can pay alone, somebody can introduce you
  3. AG-03  7 points: came to you, has the problem
     Leave the other 7 places empty. Find better accounts, do not go below 7.

ANSWER ONE QUESTION FIRST (they may belong in the list)
     AG-05  6 points now, up to 10: can this person pay without asking anybody?
            search: site:ag-five.example (team OR about OR founder)
     AG-07  7 points now, up to 10: do they have the problem today?
            search: site:ag-seven.example ("monthly report" OR "spreadsheet")
     AG-11  4 points now, up to 7: do they have the problem today?
            search: site:ag-eleven.example ("monthly report" OR "spreadsheet")

NOT NOW, under the cut-off with nothing left to find out
     AG-04 (6), AG-06 (3)

A YES WITH NO PROOF, counted as unknown. Add the link or the day you saw it
     AG-11: problem_seen
```

Shortened. AG-11 had 7 points and a place in the list until the script asked where the yes came from. Nobody had looked: the AI
had filled it in because "agencies usually report by hand". AG-06 has 3 points: nothing just happened there, nobody can introduce the founder and the contact cannot pay
alone. AG-05 looked like a no and needs one look at a team page: their report person left 24 days ago. The founder looks up
the two facts, writes the messages and spends the rest of the week finding better accounts.

First line for AG-01: "You signed up the week after you opened the second office. Which report got harder with two?"

## Month 1: no data

State check, 3 April: site open, sign-up invite only, payments live, pricing public, one integration proven.

No revenue target. Weekly activity measures instead:

| Week | Accounts researched | First conversations | Trials started |
|---|---|---|---|
| 1 | 30 | 4 | 1 |
| 4 | 35 | 9 | 3 |

## Month 3: first rates

14 closed deals (5 won, 9 lost). Win rate 36%. Stage probabilities from these deals: trial 40%, terms 90%.
The forecast turns on.

## Weekly review line

```text
Conversion trial -> terms: 3 of 7 this week (last 4 weeks: 2 of 6, 1 of 5, 3 of 8, 2 of 6)
Forecast: commit 18,000 (last week 22,000). Down 4,000: deal D moved to next quarter, buyer's budget review.
Best case 26,400 (last week 25,000). Up 1,400: deal E's trial adds 5,400, deal D takes 4,000 out.
```

## A review that came back

A sales draft says "connects to every ad platform". Review order step 2 fails: the register row says one integration
is proven. Sent back once, quoting the row id and the rule.
