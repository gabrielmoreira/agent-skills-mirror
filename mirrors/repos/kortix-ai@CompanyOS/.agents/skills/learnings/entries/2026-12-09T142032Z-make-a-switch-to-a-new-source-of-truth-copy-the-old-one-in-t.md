---
recorded: 2026-12-09T14:20:32Z
incident_date: 2026-12-08
---
# Make a switch to a new source of truth copy the old one in the same call, and copy again when the old one moved during the switch

**Rule:** When a flag moves the truth from one store to another (git to the
config volume), the flag write itself copies the old store into the new one,
then writes the flag, then copies again if the old store moved in between. A
copy that fails keeps the flag as it was. Never rely on an earlier, separate
copy step: anything that lands between the two calls is lost.

**Trigger surface:** A flag, setting or migration that changes which store a
reader trusts: `config_volume`, a storage backend switch, a cutover script.

**Incident:** 2026-12-08, near-miss in the Config Volume readiness check on
dev. The operator imported git into the volume, then turned `config_volume`
on in a second call. A change merged into git between the two calls was on
no volume, and the next session did not have it. No prod workspace had the
flag on. The switch now imports first (PR #14080).

**Enforcement:** `apps/api/src/__tests__/integration-config-volume-switch-import.test.ts`
(git moved between the import and the flag write) and REST flow `CFGV-6`
(a change merged after the import is the head after the switch).
