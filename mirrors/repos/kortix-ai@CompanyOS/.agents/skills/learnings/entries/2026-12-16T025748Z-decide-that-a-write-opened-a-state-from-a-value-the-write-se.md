---
recorded: 2026-12-16T02:57:48Z
incident_date: 2026-12-16
---
# Decide that a write opened a state from a value the write sets, never by comparing two timestamps as JS dates: they keep milliseconds, Postgres keeps microseconds

**Rule:** To know whether an upsert opened a streak, a window or a lock, return a value the statement sets only in that case (for example a counter that is 1) and test that. Never compare two returned timestamps as JS `Date`s: two writes in the same millisecond read as equal.

**Trigger surface:** Writing an upsert whose caller acts once per new state (an alert, a notification, a recovery message), or comparing `timestamptz` values in TypeScript.

**Incident:** 2026-12-16, contract lane `core-db-10` on dev: `recordChannelFailure` compared `failing_since` with `last_failure_at` after both became JS dates. A second failure in the same millisecond as the first returned "opened" again. A duplicate channel-failure alert was possible; the suite was flaky. Fixed in PR #14626.

**Enforcement:** `apps/api/src/__tests__/integration-channel-delivery-health.test.ts` ("a new streak after the recovery alerts again") calls twice back to back and expects the second to return false.
