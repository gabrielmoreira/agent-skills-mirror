---
recorded: 2026-12-05T12:13:03Z
incident_date: 2026-12-05
---
# Give every Cloudflare Worker a workflow that deploys its code, and refuse // paths at every edge

**Rule:** Every Worker under `infra/cloudflare/workers/` has a workflow step that runs `wrangler deploy` on its directory, or an entry in the manual list of `tests/unit/cloudflare-workers-deploy.test.ts` with the reason. A merged Worker fix with no deploy step changes nothing at the edge. Every edge Worker refuses a path that starts with `//` or `/\` (400) before it builds the upstream request, and copies the path onto the upstream origin (`target.pathname = url.pathname`). It never resolves the path against that origin: `new URL('//host/x', origin)` names another host.

**Trigger surface:** Adding or changing a Cloudflare Worker. Writing any proxy or redirect that builds a URL from a request path (Worker, API bounce, `Location` header).

**Incident:** 2026-12-05, found by the security review of the App custom-domain PR (#13778). The preview Worker (`kortix-preview-router`, `*.p.kortix.com`) built its API request with `new URL(path, origin)`. A request for `https://<env>-p3000-<id>.p.kortix.com//example.com/` went to example.com with the visitor's headers and cookies, and answered with example.com's page (200) on dev, staging and prod. The fix merged with #13778, but no workflow deployed this Worker: `configure-preview-edge.yml` syncs its secrets only, and its code was last deployed by hand on 2026-08-20. The same gap left staging previews answering 530: the live Worker still used a staging origin that was retired on 2026-12-03.

**Enforcement:** `tests/unit/cloudflare-workers-deploy.test.ts` fails when a Worker has no deploying workflow. `deploy-dev.yml` job `deploy-preview-router` deploys the preview Worker and probes each environment: `//example.com/` must answer 400 and `/` must answer 401. The Worker tests (`infra/cloudflare/workers/*/worker.test.mjs`) assert the 400 on `//` and `/\`.
