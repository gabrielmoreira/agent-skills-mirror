---
recorded: 2026-12-07T19:11:39Z
incident_date: 2026-12-07
---
# List every failing test of every red release lane, package-prefixed lines included, before the first fix round

**Rule:** When the release suite is red, read each red lane's full job log
before you fix anything. List every `(fail)` line and every
`# Unhandled error between tests` line. In `packages-rest`, pnpm prefixes
each line with the package (`packages/ui test: (fail) …`), so a search
anchored at `^\(fail\)` finds none of them. Search unanchored, then reproduce
each failing file locally, one file at a time, on the staging tree. Fix them
all in one PR into `dev` and one stage-fix PR into `staging`.

**Trigger surface:** Step 4 of the **kortix-release** skill (a red release
suite), and any triage of a `tests.yml` or `tests-release.yml` lane log.

**Incident:** 2026-12-07. The v0.18.2 release needed 4 release-suite runs,
about 1 h each. Run 2's `packages-rest` lane had 1 mobile failure and 4
`packages/ui` failures. The triage search was anchored at `^\(fail\)` and
found only the mobile one. Run 2's `packages-api` lane had 22 stale
`mock.module` stubs. The fix covered only the stubs that matched one quote
style. Run 3 then failed on the 7 missed files (#14014, stage-fix #14015).
That cost one extra cycle, about 1.5 h. No user impact.

**Enforcement:** none automated. The `fix-forward-traps` reference of the
**kortix-release** skill lists the stale `mock.module` stub trap. A stub that
spreads the real module (`...await import('<module>')`) cannot go stale.
