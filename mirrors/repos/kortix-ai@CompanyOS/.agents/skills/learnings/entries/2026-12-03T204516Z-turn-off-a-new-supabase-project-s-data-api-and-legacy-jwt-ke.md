---
recorded: 2026-12-03T20:45:16Z
incident_date: 2026-12-03
---
# Turn off a new Supabase project's Data API and legacy JWT keys before it holds data

**Rule:** A new Supabase project starts with the Data API (PostgREST) exposing `public` and `graphql_public`, and with the legacy JWT system on: a trusted HS256 secret and the `anon` and `service_role` `eyJ…` API keys. Before the project holds data:
- set `db_schema` to `''` (`PATCH /v1/projects/{ref}/postgrest`);
- disable the legacy API keys (`PUT /v1/projects/{ref}/api-keys/legacy?enabled=false`);
- revoke the HS256 signing key.

Kortix uses only `sb_publishable_`/`sb_secret_` keys and ES256 tokens.

**Trigger surface:** Creating a Supabase project for a region move, a restore, a preview or a new environment.

**Incident:** 2026-12-03, Frankfurt move. The three new projects ran with the Data API on until the release smoke (`SEC-K`) caught it on staging hours after the switch. Their legacy keys stayed enabled, with the `service_role` key giving full admin access, until a review the same evening. Both were turned off on dev, staging and prod with no client affected.

**Enforcement:** `SEC-K` in the release smoke checks the Data API on staging only. None yet for the legacy keys or for prod. The enforcer to build: a preflight that reads `/postgrest`, `/api-keys/legacy` and `/config/auth/signing-keys` for every project ref in the env blobs.
