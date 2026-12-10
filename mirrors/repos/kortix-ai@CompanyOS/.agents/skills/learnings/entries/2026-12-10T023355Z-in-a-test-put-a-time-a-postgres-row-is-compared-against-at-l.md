---
recorded: 2026-12-10T02:33:55Z
incident_date: 2026-12-10
---
# In a test, put a time a Postgres row is compared against at least a second back, never at now(): Postgres keeps microseconds, Date.now() milliseconds

**Rule:** When a test makes a row due, or writes a row that must read as older than a JS time, set the time at least one second back (`now() - interval '1 second'`, or an explicit `new Date(Date.now() - 1_000)` for a column whose default is `now()`). Postgres `now()` keeps microseconds and `Date.now()` keeps milliseconds: in the same millisecond the Postgres time reads as later.

**Trigger surface:** A DB test that sets `available_at`, `updated_at` or another time and then calls code that compares it with `new Date()` or a token's `iat` (queue claims, single-use setup links, leases).

**Incident:** 2026-12-10, v0.18.3 release suite: the core-db lane failed on 2 different tests in 2 attempts and cost one release cycle. A notice batch made due with `now()` was not claimed, and a key row written by the column default in the mint's millisecond made a setup link answer 409. It never reproduces on a Mac: the race needs a database round trip under 1 ms, as on Linux CI. Fixed in PR #14100.

**Enforcement:** none yet: a test-file lint that flags `available_at = now()` followed by a drain call in the same test.
