# VAS 4.1 Trust and 4.2 Studio Verification

1. Build the scan scope from the explicit flagship list, packs and Remix. Scan clean copies of the install payload with a pinned SkillSpector release and no LLM. Keep raw reports temporary. Publish only summaries tied to the paths, executable flags and SHA-256 digests actually installed.
2. Expose dated evidence and limitations in the catalog, packs, Remix, skill pages and Doctor. A changed payload loses its current result. An unavailable scan must never count as a pass. Keep scanning separate from Vercel builds and CLI dependencies.
3. Reuse Arena’s four criteria for each of the ten Remix templates. Allow local measurements and human review, then hand off failures and selected Memory to the chosen agent. Keep files out of storage and the network. Retain review decisions with saved projects and backups.
4. Test stale scans, failures, privacy, old projects, malformed imports, agent changes, mobile layout and live production. Keep the existing Git integration and budget. No paid model calls or server.

## Release boundaries

Trust describes static analysis of the distributed skill, not its dependencies at runtime or the behavior of an agent. The browser cannot enforce agent permissions. Studio measurements describe an individual artifact, not an A/B test of skill effectiveness. An unchecked item stays open until reviewed.

## Refresh the snapshot

Use the **Refresh VAS Trust** action for a full rescan. It also runs on changes to skill files or selection lists on main. The read-only workflow stages copies of the actual package files, scans with the pinned NVIDIA SkillSpector release and uploads a summary for manual review for seven days. It cannot write to main. Review the artifact before replacing `data/trust.json`. Never commit raw reports.

To reproduce, use the separate scanner environment described in [.github/workflows/trust.yml](../../.github/workflows/trust.yml) and run `python3 scripts/scan_trust.py --jobs 3 --output /tmp/trust-review.json` at the repository root with that environment active. Only scan public catalog files. Static mode uses no model API. SkillSpector can send public dependency names and versions to the free OSV service. See [offline OSV setup](https://github.com/NVIDIA/SkillSpector#offline-osv-snapshots) for disconnected use.

The fingerprint covers each relative file path, SHA-256 and executable flag. A stale result has no published score. Doctor checks managed installations locally and never starts the scanner. A scanner recommendation against installation takes precedence over incomplete coverage, then other findings. The individual reports expose coverage separately. High-severity alerts may coexist with a low aggregate score. Review the runbook and its scripts before acting.

To verify a release, run the complete Python and Node suites, build the static output and run `python3 scripts/verify_vercel_ui.py`. Confirm all current Trust IDs against the installation manifests. Only publish when tests pass and local checks show the intended evidence. For Studio, test a narrow HTML page, an overflowing page, MP4 metadata, PNG dimensions, agent handoff, backup recovery and isolation from remote files.
