# Memory: Release Manager

## Decisions
- 4.13.1 (7 Dec 2026, tag v4.13.1, commit d6e8e709) shipped with a wrong binary version: the release bumped `package.json` but not `crates/forge/Cargo.toml`, and an installed binary reports `CARGO_PKG_VERSION`. Fixed forward with 4.13.2 the same day; never move a tag or reuse a version.
- 4.13.2 (7 Dec 2026, tag v4.13.2, commit 75ed65a6) is the good release: same changes as 4.13.1 plus the crate version corrected to 4.13.2. Workflow run 47771362388 green, GitHub Release has all 5 archives plus SHA256SUMS, marked latest. Install check from the release reports v4.13.2; docker-onboard-smoke --from-release 4.13.2 passed (install + version + smoke + scaffold, host mode).
- The release bump must cover `package.json` AND `crates/forge/Cargo.toml` AND `crates/forge/Cargo.lock` (via `cargo update -p forge-anything --precise <version>`) AND the 7 plugin manifests (via `sync-plugin-version.py`). `release.sh --check` does not catch a stale Cargo.toml — it checks manifests only. `release.sh stable --live` runs the gates again; the mcp test suite flaked twice inside it (passed standalone and on the third attempt) — a flake, not a code defect, but do not tag until a full run passes.

## Lessons
- Verify the installed binary's `--version` against the tag before calling a release done; the workflow being green does not prove the version string.
- (none recorded yet.)
