---
recorded: 2026-12-06T18:24:38Z
incident_date: 2026-12-06
---
# Classify invalid manifest imports as actionable configuration errors

**Rule:** Return the existing manifest_invalid conflict for a ManifestImportError. Keep import validation strict and unexpected reader faults paging.

**Trigger surface:** An API request reads a manifest whose imported file has an unsupported key or malformed collection.

**Incident:** KRTX-5470: the HTTP error dispatcher recognized root YAML errors but treated imported-file validation errors as unhandled server faults.

**Enforcement:** apps/api/src/__tests__/unit-http-manifest-import.test.ts resolves synthetic imports through the HTTP error dispatcher and checks 409 without Sentry, with an unexpected-error control.
