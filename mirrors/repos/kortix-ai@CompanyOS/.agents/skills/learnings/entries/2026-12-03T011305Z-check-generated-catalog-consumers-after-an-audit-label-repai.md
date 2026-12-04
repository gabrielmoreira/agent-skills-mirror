---
recorded: 2026-12-03T01:13:05Z
incident_date: 2026-12-03
---
# Check generated catalog consumers after an audit-label repair

**Rule:** After changing audit labels or locale source messages, run each dependent generator with --check at the final head. Regenerate stale artifacts through their existing generator. Keep the checks enabled.

**Trigger surface:** Repairing a red Tests lane after catalog, route-label or translation changes.

**Incident:** 2026-12-03, KRTX-5384: PR #13523 repaired catalog labels but left the generated audit reference and English UI catalog stale. Merged-trunk Tests remained red in core-db and packages-rest.

**Enforcement:** tests/unit/audit-actions-doc.test.ts and packages/ui/src/i18n/i18n.test.tsx compare generated artifacts with their source catalogs. The existing navigation contract also verifies both isolated lint rules reject unsafe input.
