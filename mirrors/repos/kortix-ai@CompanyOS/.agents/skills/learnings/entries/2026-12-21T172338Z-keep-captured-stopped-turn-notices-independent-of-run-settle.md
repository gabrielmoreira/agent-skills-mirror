---
recorded: 2026-12-21T17:23:38Z
incident_date: 2026-12-21
---
# Keep captured stopped-turn notices independent of run settlement

**Rule:** Fence a delayed confirmed Stop's run settlement to its generation, but still post the captured stopped turns' historical notices. A newer wake must preserve its running run without erasing the old turn's only outcome. Reuse the per-turn idempotent notice.

**Trigger surface:** A detached confirmed-stop callback observes a resumed session or a later stop generation.

**Incident:** PR #14871: a synthetic PostgreSQL row-lock regression resumed the same session before the callback acquired its lock. Settlement was correctly skipped, but the captured stopped-turn notice was also lost.

**Enforcement:** `integration-agent-chat-working.test.ts` resumes a session while its Stop callback waits, verifies both working-state reads remain running, and asserts exactly one historical notice after replaying the callback.
