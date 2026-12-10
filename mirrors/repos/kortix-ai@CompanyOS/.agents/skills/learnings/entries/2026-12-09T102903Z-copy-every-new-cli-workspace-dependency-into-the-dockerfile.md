---
recorded: 2026-12-09T10:29:03Z
incident_date: 2026-12-09
---
# Copy every new CLI workspace dependency into the Dockerfile stages that compile the CLI

**Rule:** When `apps/cli/package.json` gains a `workspace:*` dependency, add
`COPY packages/<dir> ./packages/<dir>` to every Dockerfile stage that compiles
the CLI: `sandbox-cli` in `apps/api/Dockerfile` and `cli-builder` in
`apps/sandbox/Dockerfile`. Those stages copy a fixed list of packages and then
run `bun install`. A package missing from the list fails the install. A local
`bun build` of the CLI never shows it, because it sees the whole repository.

**Trigger surface:** A change that adds a workspace package to `apps/cli`, or a
new Dockerfile stage that builds the CLI.

**Incident:** 2026-12-09. #14037 made the CLI carry the computer agent
(`@kortix/agent-tunnel`). From that merge on, every dev deploy failed at "Build
API image" with `Workspace dependency "@kortix/agent-tunnel" not found`, so no
API or sandbox change reached dev for about an hour. Dev only: prod was not
deployed. #14069 added the COPY to both stages.

**Enforcement:** `tests/unit/cli-image-workspace-deps.test.ts` reads the CLI's
workspace dependencies and fails when a stage that compiles the CLI does not
copy one.
