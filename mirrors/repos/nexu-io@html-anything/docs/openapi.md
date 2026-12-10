# Versioned Motion HTTP contract

[OpenAPI 3.1 snapshot](../openapi/motion.openapi.json) is an initial, deliberately partial
contract for the **main-branch, cloud-container API on the application origin**. It describes
20 method/path operations (including implicit HEAD and compatibility alias operations).
It does not declare new endpoints, replace the MCP contract or change request handling.

## Consumer and routing inventory

The standalone Studio and the mounted Motion product use root-relative HTTP paths.
The platform gateway and shell were inspected at od-platform commit
`ff53e03a01c6cdd15572803736b646c19d32f8a4`; the Motion baseline is
`75824fdc6` on main.

- The platform's `apps/gateway/src/app.ts` forwards **all methods** on
  `/api/:product/*` to the configured service, preserving the complete path, query
  and redirects. Thus a configured Motion service receives `/api/motion/runtime-config`
  as-is. Its tests use `/api/motion/projects?limit=5` as a proxy fixture, **not**
  evidence that Motion implements that path.
- The same checkout does not implement legacy `/api/projects/*`, `/api/render/*`,
  `/motion-api/*`, `/auth/*`, or `/mcp` pass-through in that Hono app. The platform
  contract reserves the latter prefixes for the migration. Do not infer a rewrite
  from `/api/motion/*` to `/motion-api/*` or claim that the checked-out gateway
  implements production ingress configuration.
- The shell loads and mounts a product (`apps/shell/src/ui/ProductRoute.tsx`).
  Its capability placeholders (`apps/shell/src/bridge/placeholders.ts`) do not call
  the Motion API directly. Its registry and health calls are gateway-local
  `GET /__od/registry` and `GET /healthz`; these are not Motion operations.
- The first batch prioritizes project opening/saving, upload, file read, export
  and startup/readiness traffic. The two upload compatibility paths and the
  asset-list REST sibling are included to protect the upload/read boundary even
  though the current browser's library search uses a tool call instead.
  This is a source inventory, not production request telemetry.

### Covered operations

Paths below are external paths on the application origin. A dash in the upstream
gateway column means the checked-out platform gateway does not forward that path;
the corresponding Motion route is still the listed path when called through the
standalone/legacy ingress. Curly braces are OpenAPI path parameters.

| Method | External path | Motion upstream route (Hono) | Platform gateway | Consumer / evidence |
| --- | --- | --- | --- | --- |
| GET | `/api/health/ready` | same | — | [API readiness probe](../deploy/k8s/api-deployment.yaml) |
| GET | `/api/motion/runtime-config` | same | unchanged | Platform namespaced discovery route; [both runtime routes tested](../tests/cloud/runtime-config.test.ts) |
| GET | `/__hyperframes_config` | same | — | [cloudRuntime](../studio/src/utils/cloudRuntime.ts), legacy alias |
| GET | `/motion-api/projects` | same | — | [useWorkspace](../studio/src/motion/useWorkspace.ts), [resolveWorkspaceRoute](../studio/src/motion/resolveWorkspaceRoute.ts) |
| PATCH | `/motion-api/projects/{id}` | `/motion-api/projects/:id` | — | [useWorkspace](../studio/src/motion/useWorkspace.ts), rename |
| GET | `/api/projects/{id}` | `/api/projects/:id` | — | [useServerConnection](../studio/src/hooks/useServerConnection.ts), editor and asset-detail projections |
| GET | `/api/projects/{id}/file-source` | `/api/projects/:id/file-source` | — | [studioApiFetch](../studio/src/utils/studioApiFetch.ts) rewrites hosted legacy reads to the query-based route |
| POST | `/api/projects/{id}/text-edits` | `/api/projects/:id/text-edits` | — | [studioTextEdits](../studio/src/utils/studioTextEdits.ts) |
| POST | `/api/projects/{id}/text-edits/batch` | `/api/projects/:id/text-edits/batch` | — | [orderedProjectEdits](../studio/src/utils/orderedProjectEdits.ts) |
| GET | `/motion-api/assets` | `/motion-api/assets` (mounted `/`) | — | REST list sibling of the upload/read service; [HTTP test](../tests/cloud/assets-cas.test.ts); browser search calls `phase1/call` |
| POST | `/motion-api/assets/uploads/tickets` | `/motion-api/assets` + `/uploads/tickets` | — | [cloudProjectUpload](../studio/src/hooks/cloudProjectUpload.ts), [assetClient](../studio/src/motion/assetClient.ts) |
| POST | `/motion-api/assets/uploads/{uploadId}/confirm` | mounted `/uploads/:uploadId/confirm` | — | same upload clients; polling |
| POST | `/motion-api/assets/uploads/{uploadId}/complete` | mounted `/uploads/:uploadId/complete` | — | Legacy alias of confirm |
| GET | `/motion-api/assets/{assetId}` | mounted `/:assetId` | — | [assetClient](../studio/src/motion/assetClient.ts), fetch committed asset |
| GET | `/motion-api/assets/{assetId}/versions/{versionId}/file` | mounted `/:assetId/versions/:versionId/file` | — | [assetMediaUrl / assetDownloadUrl](../shared/asset-library.ts), media and download links |
| HEAD | same asset-file path | implicit GET handler | — | metadata probe; [HTTP test](../tests/cloud/assets-cas.test.ts) |
| POST | `/api/projects/{id}/render` | `/api/projects/:id/render` | — | [useRenderQueue](../studio/src/components/renders/useRenderQueue.ts) |
| GET | `/api/projects/{id}/renders` | `/api/projects/:id/renders` | — | same queue consumer |
| GET | `/api/render/{jobId}/{action}` | `/api/render/:jobId/:action{view\|download}` | — | [RenderQueueItem](../studio/src/components/renders/RenderQueueItem.tsx), action is view or download |
| HEAD | same render-file path | implicit GET handler | — | same component, verifies file availability |

The runtime descriptor and readiness contracts are public on the application
origin. Other operations require a browser session or supported bearer token
(PAT, OAuth 2.1 or OIDC access token) with the applicable scope, role and
workspace authorization; dev mode is the explicitly local exception. Cookie
writes enforce same-origin evidence. The OpenAPI security schemes and operation
extensions document these alternatives without implying that every token can
perform every operation. The preview/game isolated hosts have separate policies
and are outside this snapshot.

## Deliberate exclusions and known gaps

The first batch is not a denominator for the complete Hono application.
The following remaining consumer groups are outside this snapshot; the listed
method/path groups use the same upstream path unless specified otherwise.

| Methods and external paths | Caller / reason |
| --- | --- |
| GET `/api/projects`, `/api/projects/{id}/files`, `/motion-api/projects/{id}`, `/motion-api/project`, `/motion-api/project/status`; POST `/motion-api/projects`, `/motion-api/projects/{id}/open`, `/motion-api/preview/open`, trash/restore/duplicate; DELETE project | Workspace/catalog/session navigation; `useWorkspace`, `useServerConnection`, `resolveWorkspaceRoute`; different projections, not blanket aliases |
| GET/POST/PUT/PATCH/DELETE `/api/projects/{id}/files/*`, POST `/api/projects/{id}/upload`, duplicate-file, fonts/import | Legacy files route (GET is an alias for file-source); root-relative wildcard paths and multipart form upload not modeled; `useFileManager`, `useProjectFileWriter` |
| POST `/api/projects/{id}/edits`, `/edits/*`, `/file-mutations/*`, GSAP and caption operations; GET/POST history, versions and restore | Editor business semantics, excluded; `projectEditBatch`, `usePersistentEditHistory`, `gsapMutationClient` |
| POST `/motion-api/assets/uploads/{uploadId}/parts`, `/complete-multipart`; DELETE `/motion-api/assets/uploads/{uploadId}`; direct PUT to returned object-store URLs | Multipart/resume/abort boundary; `cloudProjectUpload`; ticket mode described but these operations are not yet diffed |
| PATCH/DELETE `/motion-api/assets/{assetId}`, DELETE versions, POST `/import-url`, GET/HEAD thumbnail | Other asset management; `src/routes/assets.ts` |
| POST `/motion-api/phase1/call` | `assetClient.assetRequest`, models and other tool-shaped traffic; separate MCP/tool contracts |
| GET `/api/render/{jobId}/progress` and `/api/events`; POST `/api/render/{jobId}/cancel`; DELETE `/api/render/{jobId}`; GET/HEAD `/api/projects/{id}/renders/file/{filename}` | Queue polling, cancellation and filename lookup; `useRenderProgress`, `useRenderQueue`; SSE event shape excluded |
| POST `/motion-api/projects/{projectId}/exports` or `/render`; GET `/exports` or `/renders`; GET `/motion-api/exports/{jobId}`, progress, view/download; cancel/delete | Separate export router and legacy aliases; request/status/response semantics differ from the covered Studio routes |
| GET `/api/health/live`, `/api/health`, `/motion-api/health`, `/motion-api/runtime`, `/api/environment/ffmpeg` | Health/discovery, render worker liveness; not all aliases of ready |
| GET `/api/templates*` and `/motion-api/templates*`, POST clone/open; GET `/api/integration` and `/motion-api/integration` | Intentional dual mounts in `src/entrypoints/api.ts`; out of the first batch |
| Auth, account/workspace selection, tokens, sessions, models, generations, tracking, diagnostics, project archives, model jobs and brand/game/design/scenario routes | Other product and host capabilities, not covered |
| Static assets, preview/thumbnail/media wildcard routes and long-lived streams, `/mcp`, deferred Phase 2 routes | Separate transport, media or feature contracts; no static or SSE-message schema |

The upload client retains fallback calls to `POST /motion-api/assets/uploads` and
`POST /motion-api/assets/upload`; the cloud router does not register these POST
routes on main. Do not confuse them with the registered `/uploads/tickets` route.

Known behavior to retain in the description, not fix in this change:

- An oversized text-edit request trips Hono's 32 MiB body limiter, but the
  Studio error handler currently converts the thrown HTTP exception to a 500
  JSON response rather than a 413. The HTTP regression test records this.
- Invalid stable upload request IDs currently throw an ordinary error and
  surface as 500; the schema describes the supported ID format, not arbitrary
  accidental JavaScript coercions. The ticket size aliases document both
  supported numeric and numeric-string inputs.
- A render request on `/api/projects/{id}/render` returns 200 for submission
  and replay (the separate product export router uses 202 for submission).
  A render file and an asset file return 302 with no bytes; HEAD returns 200
  metadata, without redirecting. The storage response is not this API response.
- Runtime input validation cannot express all cross-field, state, conflict,
  authorization or idempotency rules as JSON Schema. The ordered save schema
  validates the wire envelope, not whether referenced versions exist. A batch
  can have a failed suffix inside an HTTP 200 response.
- A tolerant reader accepts new response properties. Strict clients, additional
  unmodeled error paths, actual ingress behavior, large/multipart upload and
  stream semantics need separate tests. This is not a promise of full API
  compatibility or a new generated SDK.

## Generate and verify

Use the Node version pinned in [CI](../.github/workflows/ci.yml) and the existing
npm lockfile. Install dependencies with `npm ci` when needed. Use npm for
repository tasks; `pnpm run openapi:generate` and `pnpm run openapi:check` are
equivalent script runners if pnpm is already available, not dependency installation commands.

```sh
npm run openapi:generate
sha256sum openapi/motion.openapi.json
npm run openapi:generate
sha256sum openapi/motion.openapi.json
npm run openapi:check
```

On macOS use `shasum -a 256`. Generation is offline, has no service startup,
timestamp, current Git SHA or deployment configuration dependency, and produces
stable JSON bytes. The Git commit itself identifies the version of the
snapshot; `git show <commit>:openapi/motion.openapi.json` reads it. Change
the route metadata in [src/openapi](../src/openapi/), not the generated JSON.
Route paths are shared with actual Hono registrations; text-edit inputs are
converted directly from the existing Zod schemas. Other schemas describe
supported wire DTOs and are not new runtime validators.

When a covered route changes, update its metadata, generate the snapshot, then
run the HTTP contract tests:
```sh
node --test tests/cloud/runtime-config.test.ts tests/cloud/api-integration.test.ts \
  tests/cloud/assets-cas.test.ts tests/cloud/studio-diskless.test.ts tests/openapi-shadow.test.mjs
```

Build Studio first when its built files are missing. The tests verify actual
Hono route registrations and compare observed status, response body and headers
to the checked-in schema as well as maintaining the existing behavior assertions.
Request schema conversion is not a substitute for the server's validation.
CI's Source checks verifies snapshot freshness for changes outside the explicit
presentation-document allowlist.

## Shadow comparison

[Motion OpenAPI shadow](../.github/workflows/openapi-shadow.yml) is a separate
PR workflow. It pins oasdiff 1.42.0 and the Linux archive SHA-256, extracts the
specified base and head Git snapshots, validates both inputs and compares
base-to-head (old client to new server). It disables external schema references,
uses [default rules](../openapi/oasdiff.yaml), and treats WARN/ERR breaking findings
as advisory. Summary and artifact distinguish breaking, compatible and
indeterminate comparisons. Execution errors, malformed output, timeout or
missing snapshots are not compatible results. This first PR has no base document
and therefore establishes a baseline, not a successful historical comparison.
The shadow job is non-blocking and must not be configured as required.

With a checksum-verified oasdiff 1.42.0 on PATH:
```sh
node scripts/openapi-shadow.mjs base.json openapi/motion.openapi.json /tmp/motion-openapi-shadow
node scripts/measure-openapi-shadow.mjs /tmp/motion-openapi-mutations
```

The mutation harness applies 18 pre-labelled mutations (nine breaking and nine
compatible) to the actual snapshot and runs the same validator and comparison
as CI. It retains the input specs, raw results, reasons, stdout/stderr, exit
status and timings per case. It is not a replay of 18 production changes. The
wrapper tests separately exercise execution errors, missing files and malformed
results. See the snapshot and caller evidence before treating an oasdiff finding
as a product defect.
