---
recorded: 2026-12-07T21:35:24Z
incident_date: 2026-12-07
---
# Run a release job that moves build artifacts on a GitHub-hosted runner

**Rule:** A job that downloads or uploads hundreds of MB of workflow
artifacts or release assets runs on `ubuntu-latest`. It does not run on a
`vars.CI_RUNNER_*` tier. A sandbox runner behind a tier variable reaches
GitHub's artifact storage at about 0.4 MB/s. A longer `timeout-minutes` only
hides that: the dev CLI channel then takes over 30 minutes per deploy.

**Trigger surface:** You add or edit a job in `deploy-prod.yml`,
`deploy-dev.yml` or a release workflow that uses `actions/download-artifact`,
`gh run download`, `gh release download` or `gh release upload` on build
output.

**Incident:** 2026-12-07.
- v0.18.2's `attach-desktop` job stopped at its 15 min timeout twice.
  The release had no `latest-mac.yml` and no installers, so:
  - every installed desktop app's update check returned 404;
  - `/download/mac` fell back to the tag page;
  - the desktop's computer agent stayed on the old version, without the
    session link.
- The installers were attached by hand from the run's artifacts, after a
  sha512 check against each `latest*.yml`.
- The same day, four `deploy-dev` runs in a row stopped at the 15 min
  timeout of `publish-dev-release`, inside `actions/download-artifact`.
  `dev-latest` stayed behind `dev` for over an hour, so no dev-channel CLI
  got the merged fixes.
- #14030 raised `attach-desktop` to 45 min first.

**Enforcement:** `tests/unit/image-build-speed-workflow.test.ts`
(`githubHostedRunnerJobs`) pins `attach-desktop`, `attach-capture` and
`publish-dev-release` to `ubuntu-latest`. A new artifact job is not caught
automatically; add it to that set.
