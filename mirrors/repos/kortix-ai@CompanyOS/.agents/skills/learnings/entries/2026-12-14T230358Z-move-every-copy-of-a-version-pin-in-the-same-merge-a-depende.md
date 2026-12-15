---
recorded: 2026-12-14T23:03:58Z
incident_date: 2026-12-14
---
# Move every copy of a version pin in the same merge: a dependency bot moves one

**Rule:** Before you merge a dependency bot's pull request, search the tree for the old version and move every copy in the same merge, or close it. A pull request into `dev` runs no CI, so a green merge button proves nothing.

**Trigger surface:** Dependabot pull requests that touch `.github/workflows/codeql.yml`, `apps/sandbox/Dockerfile`, or `apps/kortix-sandbox-agent-server/package.json`; any bulk merge of dependency updates.

**Near-miss:** 2026-12-14, found on `dev` while preparing v0.18.15. Three merges on one evening each moved one copy of a pin:

- `node-forge` in the kortixd `package.json`, not in its `bun.lock`. The API image installs with `--frozen-lockfile`, so the staging build would have failed.
- `oven/bun` 1.4.5 in the sandbox Dockerfile. The API image, the gateway and CI pin 1.4.4.
- `codeql-action/init` 4.39.1 with `analyze` 4.39.0. Every CodeQL run failed, and a failed scan lists no alerts: read the run's conclusion before you call the tree clean.

**Enforcement:** `bun-lock-sync.test.ts` and `unit-runtime-versions.test.ts` catch the first two in the nightly run. `.github/dependabot.yml` groups `github/codeql-action*`, so its steps move together. Nothing runs these checks on the dependency pull request itself: name the test file and run it before the merge.
