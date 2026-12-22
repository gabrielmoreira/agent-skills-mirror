---
recorded: 2026-12-21T16:43:16Z
incident_date: 2026-12-21
---
# Preserve accepted replies before a stopped chat worker claims its wake

**Rule:** Check accepted continue commands while holding the session and sandbox locks before settling a stopped chat run. Exclude every Stop hold marker. Preserve queued, claimed and recently succeeded replies; a wake token alone does not cover the enqueue-to-wake interval. Keep the stopped-turn notice even when newer work prevents run settlement.

**Trigger surface:** A detached confirmed-stop callback settles a chat run that replies can reopen.

**Incident:** PR #14871: a synthetic PostgreSQL regression reproduced a delayed Stop idling a reopened worker before its wake claim.

**Enforcement:** `integration-agent-chat-working.test.ts` enqueues through the real producer, reopens the run, executes the delayed stop, then wakes and grants a real turn. It covers queued, claimed, forwarded and delivered replies, Stop markers, and old delivered history. `integration-agent-chat-threads.test.ts` retains the stopped-turn notice assertion.
