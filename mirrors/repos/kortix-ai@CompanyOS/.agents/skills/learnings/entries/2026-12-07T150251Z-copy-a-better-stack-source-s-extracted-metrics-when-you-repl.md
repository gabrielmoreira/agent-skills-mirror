---
recorded: 2026-12-07T15:02:51Z
incident_date: 2026-12-03
---
# Copy a Better Stack source's extracted metrics when you replace the source, and prove every chart and alert on it returns rows

**Rule:** When you replace a Better Stack source (new region, new name, new token), copy its extracted metrics to the new source in the same change: `GET /api/v4/sources/<old>/extracted-metrics`, then `POST` each rule to the new source. A new source gets only Better Stack's default rules. Then run the query of every chart and alert that reads the source against the new source, and require rows. Repointing the dashboard `source` variable is not enough.

**Trigger surface:** moving prod, staging or dev to another region or log source; creating a source by hand or by API; repointing a dashboard or alert to another source.

**Incident:** 2026-12-03, the EU region move. Prod API logs and the session speed canary moved to new EU sources, and every dashboard variable was repointed. The 11 prod rules (`boot_provision_ms`, `gateway_upstream_ms`, `provision_create_repo_failed`, …) and 7 canary rules (`canary_cold_ttft_ms`, `canary_failed`, …) stayed on the old US sources. For 4 days the "Session speed" dashboard showed "No data found". The alert "Prod: managed project creation failing" read a metric that did not exist, and `on_missing_data = dont_fire` kept it silent. The rules were copied on 2026-12-07; extracted metrics apply to new logs only.

**Enforcement:** none yet: a Better Stack alert on the canary source that fires when `canary_cold_ttft_ms` has no row for 3 h. The canary runs every hour, so a silent canary means the pipeline is broken.
