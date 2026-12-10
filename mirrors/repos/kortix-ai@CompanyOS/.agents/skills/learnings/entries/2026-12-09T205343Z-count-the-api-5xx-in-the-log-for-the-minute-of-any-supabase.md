---
recorded: 2026-12-09T20:53:43Z
incident_date: 2026-12-07
---
# Count the API 5xx in the log for the minute of any Supabase database or pooler setting change; the pooler reopens every connection, about 13 seconds of requests fail, and a 5-second readiness probe does not see them

**Rule:** Make a Supabase project setting change that touches connections (SSL enforcement, network restrictions, pooler mode or size, compute size) in the lowest-traffic hour, and announce a short window of failed requests before you start. Do not report "no request failed" from a readiness probe: a probe every 5 seconds samples about one request in a hundred. Count the API's `Request completed … 500` lines and the `DB ERROR` lines in CloudWatch for the minute of the change, compare them with the same minute one day earlier, and report that number.

**Trigger surface:** Changing a setting of a hosted Supabase project (CLI `supabase … update`, the Management API, the dashboard); planned database maintenance; any change that is checked only with a readiness or health probe.

**Incident:** 2026-12-07, CASA requirement 4.1.1. SSL enforcement was turned on for the prod database at 06:07:54Z, in the lowest-traffic hour. Postgres did not restart. The Supavisor pooler reopened its 38 server connections over TLS. From 06:07:58Z to 06:08:11Z, 8 API requests answered 500 with a database error (`XX000`, `EAUTHQUERY connection to database not available`). One job-queue tick and one leader-lease tick failed, and the next ticks succeeded. One audit write got `57P01 terminating connection` and was requeued. The gateway retries a 5xx usage write up to 3 times. A readiness probe every 5 seconds answered 200 in 60 of 60 checks, so the first report said no request failed. The CloudWatch count two days later corrected it. On staging (2026-12-06) the same change failed background ticks for about 12 seconds.

**Enforcement:** None yet. The enforcer to build: a script that a settings change runs, which reads the API 5xx count per 10 seconds for the change window from CloudWatch, compares it with the baseline, and prints both.
