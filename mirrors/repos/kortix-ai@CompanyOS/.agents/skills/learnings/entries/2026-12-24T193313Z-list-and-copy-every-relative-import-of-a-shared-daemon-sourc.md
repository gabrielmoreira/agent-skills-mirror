---
recorded: 2026-12-24T19:33:13Z
incident_date: 2026-12-24
---
# List and copy every relative import of a shared daemon source in the Dockerfile and image fingerprint

**Rule:** Every relative import a file in `KORTIXD_SHARED_SOURCES` pulls in must also be listed in `KORTIXD_SHARED_SOURCES` and copied into the daemon build stage of both `apps/api/Dockerfile` and `apps/sandbox/Dockerfile`.

**Trigger surface:** Adding or changing a shared source bundled by kortixd that imports a sibling file by relative path (for example `workspace-tree-client.ts` importing `./utils/string`).

**Incident:** 2026-12-24, dev deploy after #15055. `Build API image (amd64)` failed in the `sandbox-agent` stage of `apps/api/Dockerfile` with `Could not resolve: "./utils/string"` at `packages/shared/src/workspace-tree-client.ts:7:38`. The Dockerfiles copied the workspace-tree files but not `packages/shared/src/utils/string.ts`. The shared-sources test checked only direct `@kortix/*` imports, so the trunk stayed green while the dev API image could not build and the API deploy was skipped.

**Enforcement:** `apps/kortix-sandbox-agent-server/src/__tests__/shared-sources.test.ts` walks the relative imports of every shared source and fails when one is missing from `KORTIXD_SHARED_SOURCES` or from either Dockerfile.
