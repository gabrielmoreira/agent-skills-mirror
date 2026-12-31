# Worked example (invented)

Everything here is made up: the company, the people and every number.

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
