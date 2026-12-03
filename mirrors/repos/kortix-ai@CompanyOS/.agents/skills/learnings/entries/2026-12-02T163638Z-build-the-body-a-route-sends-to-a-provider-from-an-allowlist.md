---
recorded: 2026-12-02T16:36:38Z
incident_date: 2026-12-02
---
# Build the body a route sends to a provider from an allowlist; never forward a client's JSON whole

**Rule:** A route that passes a client's JSON to a provider API (storage, a sandbox provider, the model gateway) builds the outgoing body from the keys it knows, at every level it forwards. It never spreads the client's object into the call. A key the provider ignores today can get a meaning in the provider's next release, and the client then controls it.

**Trigger surface:** Writing or changing a route that takes a JSON body from a sandbox, an agent, the SDK or the web and hands it to a provider client (for storage: `apps/api/src/drives/volumes.ts`). Reviewing a provider change that adds a body or query field.

**Incident:** 2026-12-02, near miss, no customer effect. The Drive sync block upload route forwarded a sandbox's upload plan whole (`{ ...plan, overwrite: true }`). A storage change in review gave two plan keys a meaning: who a write is for, and why. Once shipped, a sandbox on a deployment that syncs drives (`KORTIX_DRIVES_SYNC=on`, a provider other than Platinum) could have named any person on a Drive commit. The switch is off in every Kortix environment, so the route was not reachable there. An independent review of the storage change found it before either side merged. PR #13485.

**Enforcement:** `apps/api/src/__tests__/integration-drive-access-enforcement.test.ts` ("a block upload plan reaches storage with only the keys the route knows"): a plan with forged top-level and per-file keys reaches the storage call with `path`, `size`, `blocks` per file and `overwrite` only. This route was the only forwarder on 2026-12-02: every other caller of a storage write builds its own body. No lint rule finds a new one: the reviewer of a new provider call checks for a spread of request JSON.
