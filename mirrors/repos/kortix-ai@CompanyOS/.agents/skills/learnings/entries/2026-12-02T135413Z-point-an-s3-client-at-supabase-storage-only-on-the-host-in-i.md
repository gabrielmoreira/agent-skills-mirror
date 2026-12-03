---
recorded: 2026-12-02T13:54:13Z
incident_date: 2026-09-25
---
# Point an S3 client at Supabase Storage only on the host in its STORAGE_PUBLIC_URL; prove every new store with a real read

**Rule:** Supabase Storage (v1.60.4) checks every S3 protocol signature against the host of its `STORAGE_PUBLIC_URL` when that is set. A client that calls an internal hostname (`supabase-kong:8000`) gets `403 SignatureDoesNotMatch` on every request, with the right keys. On self-host, an API object store goes to the project snapshot store (bundled MinIO, or the operator's bucket in external mode), never Storage's S3 endpoint. Before a new store wiring merges, run one real `HeadObject` or `ListObjects` through it on the target stack. A `[config-releases] store put … failed` line is a broken store, not a cache miss.

**Trigger surface:** Wiring any S3 client (config archives, snapshots, Capture) to a store behind a proxy; changing `kortix-compose.yml` store keys; a self-host domain move.

**Incident:** 2026-09-25 to 2026-12-02, every self-host since #7403. Each config release publish failed with `403`, so the archive cache never held an object and the route rebuilt every archive from the Git mirror. It was found during an attended update of an enterprise box. That box also showed that a domain move left Storage, Studio and Functions on the old origin, because `KORTIX_DOMAIN` did not restart them. Fixed in PR #13465.

**Enforcement:** `apps/cli/src/self-host/__tests__/compose-assets.test.ts`: the compose tests fail when config archives point at `/storage/v1/s3`, and the domain test fails when a service that reads a URL derived from `KORTIX_DOMAIN` is missing from its restart list.
