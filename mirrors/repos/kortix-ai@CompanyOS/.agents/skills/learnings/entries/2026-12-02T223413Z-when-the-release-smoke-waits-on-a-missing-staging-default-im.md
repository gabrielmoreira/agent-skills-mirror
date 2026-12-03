---
recorded: 2026-12-02T22:34:13Z
incident_date: 2026-12-02
---
# When the release smoke waits on a missing staging default image, rebuild it by restarting the staging worker

**Rule:** Dev, staging and every laptop stack share one Platinum org (one `PLATINUM_API_KEY`). Each one's snapshot GC keeps only the 12 most recently used `kortix-default-*` images and deletes the rest (`QUOTA_GC_KEEP_FRESHEST_DEFAULTS`, `apps/api/src/snapshots/quota-gc-select.ts`). A staging default that nothing boots for a few hours gets deleted. When `deployed api smoke` fails with `Timed out waiting for current default sandbox image readiness`, look up staging's default in Platinum (`GET https://api.platinum.dev/v1/templates?name=<snapshot>`, staging key). If it is missing, restart only the staging worker: `aws ecs update-service --cluster kortix-staging-euw2 --service kortix-staging-euw2-worker --force-new-deployment` (same task definition). Its startup pre-build rebuilds the image in ~5 min. Then rerun the smoke job. Never re-promote for this: the tree is not at fault.

**Trigger surface:** A release gate whose `deployed api smoke` times out on image readiness; staging idle for hours (an outage, a night) before a gate; reading `[snapshot-gc] … superseded default (beyond freshest N)` in staging logs.

**Incident:** v0.16.10, 2026-12-02. Staging built its default image at 16:56Z. A GitHub Actions outage (16:26–19:25Z) left staging idle for 3 h, while laptop and dev stacks created ~20 newer defaults in the shared org. At 19:57Z the image was gone (no delete appears in staging's logs, so another stack's GC removed it). The smoke polls `GET /v1/projects/:id/snapshots` and never boots a session, so nothing started the self-healing rebuild: it timed out after 924 s. A worker restart at 20:20Z rebuilt the image by 20:27Z, the automatic rerun passed, and the gate went green at 20:30Z.

**Enforcement:** none yet: KRTX-5382 (give staging its own Platinum org, or have the smoke start the rebuild when the current default is missing).
