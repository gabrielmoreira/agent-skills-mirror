---
recorded: 2026-12-17T16:13:17Z
incident_date: 2026-12-14
---
# Compare a stored jsonb object to a freshly built one by its fields, never by JSON.stringify

**Rule:** Postgres `jsonb` reads object keys back shortest first, not in the order they were written. A "did it change?" check that compares a `jsonb` value to a freshly built object with `JSON.stringify` never matches. Compare the fields, or rebuild the read value in the writer's key order in the one function every caller reads it through, as `recordedSessionNetwork` (`apps/api/src/platform/services/session-network.ts`) now does.

**Trigger surface:** any no-op guard over a `jsonb` column or `metadata` key: `applySessionNetworkPolicy` (`apps/api/src/projects/lib/session-network-apply.ts`), and every other "skip the provider call when unchanged" check that stringifies a stored object.

**Incident:** 2026-12-14, an enterprise self-host workspace whose agent sets `network.allow`. The recorded policy read back as `{denyOut, allowOut}`; the desired one is `{allowOut, denyOut}`. Every merge to the default branch re-sent an unchanged policy to every running session 10 s later (`NETWORK_APPLY_WINDOW_MS`). Platinum closes all of a sandbox's proxied connections on each policy apply, so 4 change-request merges in 15 min cut 4 in-flight model streams (`ECONNRESET`, gateway `499 client_aborted`) in one long research turn. Prod Cloud logged 6 such pushes in 14 days, all to stopped sandboxes. Fixed in #14709.

**Enforcement:** `apps/api/src/platform/services/session-network.test.ts` "recordedSessionNetwork reads a jsonb-reordered policy back equal to the desired one". None yet for other `jsonb` no-op guards: a lint rule against `JSON.stringify(a) === JSON.stringify(b)` would catch the class.
