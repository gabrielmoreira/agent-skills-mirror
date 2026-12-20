---
recorded: 2026-12-20T01:03:21Z
incident_date: 2026-12-20
---
# Retry every Docker Hub call in a release job, the read before signing included

**Rule:** Wrap every `docker pull` and `docker buildx imagetools` call of a release workflow in the `hub()` retry (30/60/120 s), also a read whose image was just written. When one fails on `429`, the images exist and prod still serves the old version: wait for the run to end, then `gh run rerun <id> --failed`.

**Trigger surface:** adding or editing a step that calls Docker Hub in `deploy-prod.yml`, `deploy-staging.yml` or `promote-self-host-stable.yml`; a `Deploy Prod` run that fails in `Re-tag staged`.

**Incident:** 2026-12-20, v0.18.21. `Deploy Prod` re-tagged all three images and signed two. The digest read for the third signature got `429 Too Many Requests` and had no retry, so the job failed and every roll job was skipped. Prod kept serving v0.18.20. The failed jobs cannot be rerun before the run ends, and the Kortix Capture installers were still building.

**Enforcement:** `tests/unit/release-docker-hub-retry.test.ts` fails on a Docker Hub call without the retry in the three workflows. `tests/unit/cosign-sign-attest.test.ts` proves that the signer retries a registry rate limit.
