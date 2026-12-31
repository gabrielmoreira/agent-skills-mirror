# Worked example (invented)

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
