---
recorded: 2026-12-16T02:57:46Z
incident_date: 2026-12-16
---
# Read a dependency audit report through a buffer no advisory can overflow: one advisory on a common package lists every path to it

**Rule:** Give a script that parses a dependency audit's JSON a buffer far above any report size (1 GiB), and make a parse failure name the size it got. A moderate advisory on a package nearly everything depends on lists every path to it.

**Trigger surface:** Writing or changing `scripts/ghsa-audit.mjs`, or any CI step that spawns `pnpm audit --json` or `bun audit` and parses its stdout.

**Incident:** 2026-12-16, release v0.18.16: GHSA-rfgr-cjwv-66j6 (semver ReDoS) made the root `pnpm audit --json` report 412 MB. The 64 MB `maxBuffer` cut it, and the tripwire said "pnpm audit gave no JSON report" without naming the advisory. The fix pinned semver 7.8.6 / 6.3.2 in all three lockfiles (PR #14625).

**Enforcement:** `scripts/ghsa-audit.mjs` reads up to 1 GiB (PR #14625). It runs in `ci.yml` (GHSA lockfile advisory check) and `scripts/pre-promote-tripwires.sh`.
