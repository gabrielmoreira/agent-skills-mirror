---
recorded: 2026-12-04T09:46:19Z
incident_date: 2026-12-04
---
# Distinguish a deleted runtime handler from workspace config

**Rule:** Refuse queued dotted-handler runs when their runtime row is gone. Never turn a missing owner row into config-handler authority.

**Trigger surface:** Rechecking event visibility, agent access and App access at trigger execution.

**Incident:** PR #13692, KRTX-5419. Security review found that deleting a runtime handler after queueing let its private App event read use config authority.

**Enforcement:** `apps/api/src/events/integration-event-visibility.test.ts` deletes queued runtime handlers before draining private App events and public-event agent/App targets, and asserts skipped runs with no App delivery.
