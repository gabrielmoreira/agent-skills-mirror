# Worked example: Company A finds its biggest drop

Invented company, invented numbers. A self-serve scheduling tool with about 400 new accounts a month.

## Inputs

- Activation (from `activation-definition.md`): "first booking received within 7 days". Doers retained 52 percent at
  week 4 against 14 percent for non-doers (n = 120 and 280).
- Funnel for last month, test and internal accounts excluded (11 removed):

| Step | Event | Accounts | From previous |
|---|---|---|---|
| Sign up | `account_created` | 400 | |
| Connect a calendar | `calendar_connected` | 236 | 59% |
| Share a booking link | `link_shared` | 160 | 68% |
| First booking received | `first_booking` | 120 | 75% |

## Walk-through findings

One fresh account at 1440 and 390 px. Row 2 is S2: the calendar step asks for full read and write access with no line
saying why. On the phone the "skip for now" link sits below the fold.

## Biggest drop

Connect a calendar loses 164 accounts, more than the other two steps together (116). That is the pick.

## Experiment card

```
Change: one line under the connect button saying what is read and why, plus "skip for now" above the fold
Step it should move: calendar_connected · today: 59%
Hypothesis: because users stall at an unexplained permission, explaining it will lift the step to about 68%
Read on: after 300 new accounts · keep if the step is at or above 65%, revert if at or below 57%
Guardrails: first_booking rate, support tickets about access
Excluded: test accounts, internal accounts
Owner: growth product manager · reader: product analyst
```

## Is an A/B test possible?

```
python3 scripts/sample_size.py n --base 0.59 --target 0.68 --monthly 400
per arm: 446 (total 892)
months of traffic: 2.2
```

A test is possible but slow. The team picks a dated switch and a cohort read after 300 accounts.

## Cohort read (after the switch)

| Signup week | New accounts | Connected by day 7 |
|---|---|---|
| Before, weeks 1 to 3 | 290 | 171 (59%) |
| After, weeks 4 to 6 | 305 | 207 (68%) |

Read: up 9 points. A price page change also shipped in week 5, so this is before and after, not proof of cause.
Keep, per the rule.

## Hand-back

- Funnel map, walk-through rows, the card and the cohort read.
- To `ux-writer-agent`: final words for the permission line.
- To `product-analyst-agent`: confirm the week 5 price change did not shift the mix of sign-ups.
