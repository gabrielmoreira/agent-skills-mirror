# Worked example (invented)

Everything here is made up: the company, the people and every number.

## Day one: 14 rows, one founder

A founder sells a booking tool to studios and keeps leads in one sheet (`scripts/sample-leads.csv`). She asks: "Who do I write to
today?" The first run comes before any question:

```text
$ python3 scripts/today.py scripts/sample-leads.csv --today 2026-12-31
LEADS on 2026-12-31: 14 rows, 13 people
WRITE TO THESE 7 TODAY
 1. Mira Holt (row 2): you owe an answer: they wrote 7 days ago, you have not since. Message 1
 2. Ana Reis (row 4): your own date to come back was 2026-12-29. Message 2
 3. Studio Nord (row 5): new and never written to. Message 3
 4. Ben Okafor (row 3): has your price, silent for 9 days. Message 4
 5. Omar Said (row 12): tried it or saw it, silent for 8 days. Message 5
 6. Paolo Neri (row 8): never answered, your message is 12 days old. Message 7
 7. Kim Larsen (row 11): was close, silent for 90 days: one honest last question. Message 8
```

Shortened. The sum: 7 today, 5 not today, 1 by hand, together 13 people. Ines Duarte stands in rows 9 and 10, once as a customer
and once as a cold lead. She is counted once, as a customer. Lea Brandt wrote "no more emails" into an answer that the founder only
kept as a note: she is in no list.

The surprise is number 1. Mira asked a question a week ago. The sheet said "Demo done", so it looked as if Mira had gone quiet.
Message 1, filled from the note:

> Hi Mira, sorry for the slow answer. You asked if two teachers can share a login. They cannot, each teacher gets their own and
> the second one costs nothing extra. Does that settle it, or is there something else in the way?

The answer in the middle came from the founder, who was asked for it. The largest deal in the sheet (Kim, 3,600) comes last: 90 days of
silence weigh more than the amount.

# A year later: the same company with a long list

## The ask

A small company sells a booking tool to studios. Its marketing lead writes: "We send newsletters to everyone. Sales
says the leads are cold. Tell me who to message next and whether any of it works."

## Step 1. Consent and suppression

The agent loads four files from an ignored `data/` folder: `people.csv` (1,184 rows), `events.csv`, `sends.csv` and
`replies.csv`, plus `suppression.csv` (63 entries). It asks for parameters and the lead gives these:

```json
{"stages": ["trial-started", "setup-done", "quote-sent", "trial-ended"], "late_stages": ["quote-sent"],
 "active_cutoff_days": 41, "credit_window_days": 13, "interested_stale_days": 7, "stuck_days": 8,
 "read_no_reply_min": 3, "future_need_days": 22, "future_nudge_template": "later-1",
 "never_reached_days": 33, "quiet_days": 57, "internal_domains": ["example.org"]}
```

Count check: 63 suppressed, 11 internal, 138 with no lawful basis. Those 138 go to `needs_basis` and get nothing.

## Step 2. Segment at send time

`programme.py segment` shows that last month's "everyone" newsletter went to 312 cold people, 207 people mid-trial and
380 customers. One studio got the cold welcome on the day after it bought. Segmenting on the send date catches that.

## Step 3. Programme matrix

The agent writes a matrix with four funnel rows (one per stage), one cold row and two existing rows. Every row stops
on any reply. "Quote sent" hands replies to sales.

## Step 4. Next lists

```text
removed suppressed: 63
removed internal or test: 11
interested_no_action: 14
stuck_late_stage: 21
open_never_messaged: 47
read_no_reply: 58
all_failed: 19
bought_no_message: 26
future_need_nudge: 8
never_reached: 33
not_interested_hold: 17
needs_basis: 138
```

All 47 "open, never messaged" people are in the "setup-done" stage. It had no cadence at all.

## Step 5. Credit

With a 13-day window, the quote-sent cadence recovered 23 of 88 journeys (26.1%). Credit by message number: first 15,
second 6, third 2. The cold welcome series recovered 4 of 312. Six purchases came before any send and are shown as
organic.

## Step 6. Weekly readout

| Head | What happened | Action 1 | Action 2 | Action 3 |
|---|---|---|---|---|
| Cold | 4 of 312 moved | Cut the series to two messages | Ask copy for a new opening angle | Review list sources with RevOps |
| Funnel: quote sent | 23 of 88 moved, most on message one | Call the 21 stuck people this week | Test a shorter second message | Keep the third message under watch |
| Funnel: setup done | No cadence existed | Lifecycle copy for this stage | Wire the entry rule | Re-run lists next week |
| Existing | 26 bought and heard nothing | Start the new-customer series | Customer success owns replies | Check the win-back list next month |

## Hand-offs

- 14 interested people with the message they answered: Sales Development Representative Agent.
- Copy for the "setup done" stage: Lifecycle Messaging Manager Agent.
- 19 addresses where every message failed: Revenue Operations Analyst Agent, for a records check.
- The lawful basis gap for 138 people: Compliance Manager Agent.

Nothing was sent. The lead approves each cadence before it goes live.
