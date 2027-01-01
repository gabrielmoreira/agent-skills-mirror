# Worked example: alone at two in the morning (invented)

Everything is made up. One founder sells a booking app that runs at Render. At 02:08 a customer writes: "Your site is broken."

```text
$ python3 scripts/site_check.py https://app.shop.example/login --text "Password"
https://app.shop.example/login
  YOUR APP: 502 at Render: the host is up and gets no good answer from your app. It crashed, it starts or it is out of memory. Roll back if you deployed today
  Seen: status 502, 0.4 s, answered by Render, certificate 61 days left
  Rollback at Render: references/roll-back.md
```

Domain, certificate and host are out of the question after one line. The last deploy was at 01:52. Did it change the database? "No, only a
new library." So the way back is safe.

| Time | What |
|---|---|
| 02:08 | Customer writes |
| 02:10 | Check: YOUR APP |
| 02:14 | Render, Deploys, Rollback on the deploy of 18:20 |
| 02:19 | Check: FINE FROM HERE. The founder signs in and makes a test booking |
| 02:25 | Line to the customer: "It works again since 02:19. The night's bookings before 01:52 are all there. Bookings after that did not go through, please make them again." |

Down from 01:52 to 02:19: 27 minutes. In the morning the log shows a missing variable that the new library needs. The founder adds it, turns
automatic deploys at Render back on (the rollback had switched them off) and pushes again. The one change: the check runs every five
minutes from outside, so that next time the phone rings before a customer writes.

# Worked example: a small team by day (invented)

Company A runs a booking app. SLOs: availability 99.9% and latency 95% under 500 ms, both over 30 days.

## 09:12 the page

The availability burn rate passed 14 over the last hour. The engineer checked the health line: deploy ok, jobs ok,
endpoints red (the booking API returned 503 on a third of calls).

## 09:14 declare

SEV2: one core feature (booking) failing for many users. Roles: incident lead (the lead), comms (support head),
scribe (the engineer).

## First 15 minutes

- Impact: about a third of booking calls fail since 08:58.
- What changed: a config change at 08:55 lowered the database connection pool from 50 to 10.
- Log query, 08:43 to 09:13, route /api/bookings: "connection pool exhausted" from 08:58.
- Rollback change card drafted with the dry-run output. The lead approved it. A named human ran it at 09:24.

## Timeline

| Time | What was seen or done | Who |
|---|---|---|
| 08:55 | Pool size changed from 50 to 10 | Config change |
| 08:58 | First pool errors | Logs |
| 09:12 | Burn-rate page | Alert |
| 09:24 | Rollback applied | Named human |
| 09:31 | Errors back to zero | Engineer |
| 10:01 | Closed after 30 quiet minutes | Incident lead |

## Customer notes (drafted, sent by support)

09:20 investigating; 09:35 fixed and watching; 10:05 resolved.

## Review actions

| Action | Owner | Due | Type |
|---|---|---|---|
| Add a connection peak line to the weekly check | Engineer | 1 week | Detect |
| Change cards for pool settings need a load test | Lead | 2 weeks | Prevent |
| Alert on "pool exhausted" errors above 1% | Engineer | 1 week | Detect |

Budget used: about 9 of 43 minutes this month.
