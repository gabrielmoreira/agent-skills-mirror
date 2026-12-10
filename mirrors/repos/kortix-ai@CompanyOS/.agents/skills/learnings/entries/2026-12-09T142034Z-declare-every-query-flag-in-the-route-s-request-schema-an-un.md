---
recorded: 2026-12-09T14:20:34Z
incident_date: 2026-12-08
---
# Declare every query flag in the route's request schema: an undeclared one is dropped, and a dry run runs for real

**Rule:** A route that changes state and takes a flag such as `dry_run` must
declare it in `request.query` and read it from `c.req.valid('query')`. An
undeclared query parameter is not rejected: the route ignores it and runs the
real write.

**Trigger surface:** Adding a `dry_run`, `force` or `preview` option to an
admin or operator route, or calling an operator route with one.

**Incident:** 2026-12-08, near-miss in the Config Volume readiness check on
dev. `POST /v1/admin/api/projects/:id/config-volume/import?dry_run=1`
imported for real and wrote a volume version: the route never declared
`dry_run`, though the import function supports it. Test workspaces only. The
route now declares and passes it (PR #14080).

**Enforcement:** `apps/api/src/__tests__/integration-config-import-http.test.ts`
("dry_run=1 (or true) answers would_import ... and writes nothing").
None yet for other routes: a lint that flags a route reading a query key its
schema does not declare.
