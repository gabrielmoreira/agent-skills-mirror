---
recorded: 2026-12-06T23:54:46Z
incident_date: 2026-12-06
---
# Run the active reaper through the shared recovery gate before declaring loss

**Rule:** Route active-row removal observations through `recoverRemovedParkedRuntime`. Preserve the returned claimed row only after `preserve-lost`; leave accepted and indeterminate recoveries to their owner.

**Trigger surface:** `box-reaper.ts` reconciliation of a provider `removed` status.

**Incident:** KRTX-5492: active reconciliation bypassed the recovery gate used by parked verification and stuck provisioning. A recoverable failed start could therefore be classified as permanent loss.

**Enforcement:** `integration-reaper-removed-recovery.test.ts` runs the real reaper and recovery writes against PostgreSQL. Running, recovering, unavailable and thrown provider answers all fail without the gate. `sandbox-reaper.test.ts` retains local-only reconciliation for retired providers.
