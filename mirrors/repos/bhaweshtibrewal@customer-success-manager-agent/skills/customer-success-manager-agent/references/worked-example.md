# Worked example: one Monday, then one account from amber to renewal

Everything here is invented. A founder alone sells a small project tool and looks after nine accounts
(`scripts/accounts.csv`). Contact ids only.

## Monday, 7 September: the run

```text
$ python3 scripts/week.py scripts/accounts.csv --today 2026-09-07
SEND THIS WEEK (5 of 5)
  AC-034  note 7, renewal: renews in 43 days, last used 26 days ago: version B
  AC-038  note 3, used once: used once, 28 days ago
  AC-032  note 1, first step: signed up 14 days ago, not set up
  AC-031  note 4, unused seats: 8 of 20 seats in use
  AC-036  note 8, win-back: last used 79 days ago

WAIT
  AC-033  signed up 6 days ago, not set up. Note 1 on 2026-09-09 at the earliest, something else just went out

DO NOT WRITE
  AC-035  last used 21 days ago. Note 5 went out 7 days ago and changed nothing. Call once or let it go
  AC-039  asked not to be written to

NO NOTE NEEDED
  AC-037  in use, nothing to fix
```

Asked "who went quiet?", the founder would have written to AC-035 and AC-039, the two that must be left alone. AC-034 is
the one worth most care: it renews in 43 days and hardly uses the tool, so it gets the honest version of the note.

The note to AC-034 (44 words):

> Hello, your plan renews on 20 October at 60 a month. I can see that you have hardly used it since August. Is it still
> worth it to you? If not, we can make it smaller or stop it. I would rather ask now.

The rest of this page follows AC-031.

## Week 1: the account line

```
AC-031 · owner c-301 · seats bought 20, 8 in use · health amber · since week 1
Tools: chat and calendar connected
Last said: "The design team never got going." (c-301, week 1)
Next: note on unused seats drafted week 1 · review week 2
```

Health score: seats in use amber, usage trend amber (falling one week), champion green, tickets green, last said
amber. Two ambers, so amber.

## Week 1: the personal note (draft, 58 words)

> Hi, you mentioned the design team never got going. A simple start is one shared board for their next review.
> The setup guide has a two-minute template for it (link). If it helps, I can forward a short note you can send them
> explaining how quick joining is. Or reply and tell me what got in the way.
>
> <sender>

## Week 3

c-301 forwarded the note. 14 of 20 seats in use. Usage rising. Score moves to green with the date.

## 90 days before renewal

QBR booked with c-301. Health is green. The finance head (c-302) signs the renewal.

## The QBR (excerpt)

```
QBR · AC-031 · Q2 · prepared with c-301
1. Goal: "Every design review runs from one board."
2. This quarter: 11 reviews run from boards (c-301, week 10). Seats in use 14 of 20 (admin view, week 10).
3. Worked without help: board templates.
4. Blockers: calendar sync for one team, cleared by support ticket.
5. Next quarter: "Bring the research team in."
7. Next steps: research team intro | c-301 | week 12
```

## 30 days before renewal

c-301: "We're renewing, and we want to talk about the research team." The founder answers the same day with
the price for the extra seats.

## Later: an event offer and the reply ladder (invented)

Thresholds set by the owner: urgent within 30 days, soon within 90 days. The same invented account tells its owner
it is opening a second site. The manager drafts one note within the event window: "Good news
about the new site. The reporting module can show both sites in one place. Want a 20-minute walk-through?" The
automated series had no message for this event, so there is no clash. The customer replies "we need it before the
site opens next month". That is inside 30 days, so it is graded urgent and goes to the account executive the same
day with the message it answered. With no account executive, that is you: answer before the day ends.
