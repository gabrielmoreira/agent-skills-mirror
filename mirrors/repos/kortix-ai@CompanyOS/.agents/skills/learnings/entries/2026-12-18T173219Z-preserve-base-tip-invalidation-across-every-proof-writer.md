---
recorded: 2026-12-18T17:32:19Z
incident_date: 2026-12-18
---
# Preserve base-tip invalidation across every proof writer

**Rule:** Clear the tip on an explicit move and retain an invalidation fence across subsequent claims. Reject proofs whose upstream work started before that fence. Treat a boot SHA as a hint only when a current shared proof agrees with the mirror.

**Trigger surface:** Shared base-tip checks, asynchronous mirror proof publication, and config-release descriptor boot hints.

**Incident:** KRTX-5831 reproduced stale descriptors with a real local Git upstream and PostgreSQL. A held re-check exposed the old tip; a late publisher and a matching stale boot hint independently restored the stale answer. Hosted incidence was not measured.

**Enforcement:** `apps/api/src/config-releases/base-tip.integration.test.ts` uses barriers for invalidation, publishers, TTL sharing, and late claim completion. `apps/api/src/__tests__/integration-config-release-base-move.test.ts` verifies the authenticated descriptor's exact commit, file blob, assignment, and scope.
