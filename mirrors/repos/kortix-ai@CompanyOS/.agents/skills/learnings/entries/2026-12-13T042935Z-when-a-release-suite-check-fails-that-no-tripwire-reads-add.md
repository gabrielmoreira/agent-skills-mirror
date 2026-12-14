---
recorded: 2026-12-13T04:29:35Z
incident_date: 2026-12-13
---
# When a release-suite check fails that no tripwire reads, add it to scripts/pre-promote-tripwires.sh in the same release

**Rule:** When the release suite fails on a check that `scripts/pre-promote-tripwires.sh` does not run, add that check to the script in the same release cycle, if it runs in seconds with no database. Name the release in a comment above the line. A change that adds a route or a feature flag also regenerates the operation catalog (`bun apps/api/scripts/operation-catalog.ts` with the placeholder env of `dump-routes.ts`) and names the flag in every locale, before its merge into `dev`.

**Trigger surface:** triaging a red `full suite + quality gates` on a release pull request; merging a pull request that adds an API route or a feature flag.

**Incident:** 2026-12-13, v0.18.8. The release suite ran 3 times, about 1 h each. Run 1 failed on a `one` plural case in 2 locales, which only the Frontend build's `lint:i18n` reads (fix #14435). Run 2 failed in 3 lanes on 1 feature-flag pull request (#14410). The tripwires had found its route manifest, audit labels and database-error echo. They did not run the 6 checks that failed next: the worker scope wiring, the OpenAPI route coverage, the operation catalog, the SDK served-flag list, and the flag names in 2 web tests (fixes #14444, #14447). Run 3 passed. 1 h after the release, a pull request that added 3 routes (#14442) left the same operation-catalog check red on `dev`.

**Enforcement:** `scripts/pre-promote-tripwires.sh` now runs `lint:i18n` (#14435), the 3 API tests in "api tripwires", and the new "feature flag registry" check (3 tests). Together they add about 7 s. Nothing yet blocks a merge into `dev` that skips the catalog regeneration: the nightly `Tests` run and the tripwires find it.
