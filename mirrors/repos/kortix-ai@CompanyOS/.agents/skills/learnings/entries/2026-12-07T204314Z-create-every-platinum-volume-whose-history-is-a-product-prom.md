---
recorded: 2026-12-07T20:43:14Z
incident_date: 2026-12-07
---
# Create every Platinum volume whose history is a product promise with never-expire retention; storage's default keeps only the newest 50 commits and the last 7 days

**Rule:** When users read a block volume's commits as "every version" (config volumes, anything that restores from `listVolumeCommits`), set `retention: {"mode":"never_expire"}` on it, and set it on the volumes made before. Storage's default (`retention: null`) keeps the newest 50 commits and every commit of the last 7 days; an older commit expires and its data is deleted 48 h later. When a plan task defers such a clause until another task deploys, give the clause its own row.

**Trigger surface:** Creating or opening a Platinum block volume whose history a page, an API or the docs promise. Closing a plan task with a clause that waits for another task's deploy.

**Incident:** 2026-12-07, the Config Volume Plan's dev check. Config volumes kept the default history, though the docs say "Kortix keeps every version": a workspace past 50 config versions would lose each version older than 7 days. P3.1 deferred never-expire "when P2.2 is deployed"; Platinum shipped P2.2 on 2026-12-06 and no row picked the clause up. Caught before any prod workspace had the flag: dev held 1 config volume with 29 versions, nothing lost. Fixed in PR #14029 (an open sets never-expire with one PATCH), and the dev volume was set by hand.

**Enforcement:** `apps/api/src/projects/config-volume/config-volume.test.ts` (first use: a new volume gets one PATCH to never-expire; an older volume is set when opened) and `integration-config-volume-provision.test.ts` (a provisioned volume reads never-expire). The deferred-clause half has none yet: a plan check that lists every open "when <task> is deployed" clause.
