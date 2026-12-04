---
recorded: 2026-12-03T13:54:01Z
incident_date: 2026-12-03
---
# Abort a live-check script at its first failed step, and delete a provider resource only by an id the same run created and checked

**Rule:** A script that creates and deletes provider resources (Platinum volumes, sandboxes, projects) stops at its first failed step (`set -euo pipefail`, or an explicit check after each step). It records each id when it creates it, and its cleanup deletes only recorded ids that match the provider's id format (`vol_…`, a UUID project id). A delete never takes an id from command output that was not checked.

**Trigger surface:** Writing a local live check or verification script against a worktree stack that calls Platinum or another real provider, including its exit-trap cleanup.

**Incident:** 2026-12-03, Config Volume Plan P6.1 live check, an orchestrator scratch script. The seed step failed, the script went on with an empty project id, and its volume delete step ran with error text as arguments. Config validation (`KORTIX_URL` unset) stopped it before any provider call, so nothing was deleted. A local stack calls a real Platinum service: a delete with a wrong but well-formed id would have removed another run's volume.

**Enforcement:** none yet: the script was a local scratch file. Enforcer to build: one shared delete helper for live checks that refuses an id the same run did not create.
