---
recorded: 2026-12-04T18:32:35Z
incident_date: 2026-12-04
---
# Resolve a sandbox's provider ingress once per port and share it; never mint a token per proxied request

**Rule:** Resolve a sandbox's provider ingress (URL and preview token) through the shared cache in `sandbox-proxy/backend.ts` (`resolveSandboxIngress`): one provider call per sandbox port per 5 minutes, shared by concurrent requests. Never mint a token per proxied request. A browser page load is a burst of ~200 requests, and a per-request mint turns it into ~200 provider writes and ~200 revocation lookups at once. An error the edge Worker must retry keeps a code the Worker recognizes: Cloudflare replaces an origin `502` with its own page.

**Trigger surface:** Any proxy path to a sandbox or App machine: `apps/hosting.ts` `ingress()`, `apps/public-proxy-handler.ts`, the session proxy (`sandbox-proxy/forward/`), and any status code the App proxy returns for a burst failure (`infra/cloudflare/workers/apps-router/worker.mjs` decides what it retries).

**Incident:** 2026-12-03 and 2026-12-04, the public Documenso DPA link (Settings › Security). Each App request called Platinum `POST /expose` for a fresh token, and Platinum ran one `token_revocations` SELECT per request. A fresh page load lost 92 of 206 files on 12-03 (`app_starting`, `503 revocation-unavailable`). The edge retries (#13630, #13636) hid it until API v0.17.0 (#13633, 12-04 06:25Z) answered the same failure with `502 app_upstream_unavailable`. Cloudflare swapped it for its "Host Error" page, the Worker did not retry it, and 74 of 206 files failed on every load. A dev App measured 56 of 212 failed, median 3.1 s, before the fix. Separately, a Platinum prod host roll interrupted the App's `/data` volume about 11:10Z on 12-04. Documenso's own Postgres died without a log line, and nothing restarted it until 18:19Z (company `apps/documenso/entrypoint.sh` now restarts it within 10 s).

**Enforcement:** `apps/api/src/apps/hosting-ingress-cache.test.ts` (212 concurrent `ingress()` calls make 1 provider call; a refused token is minted once more); `public-proxy.integration.test.ts` (a `404` with `x-pt-edge-verdict` drops the cached token, and GET/HEAD go once more); `worker.test.mjs` (a `502` without `x-pt-edge-served` is retried); Platinum `sandboxProxy.revocation.test.ts` (200 concurrent requests with one token run 1 lookup).
