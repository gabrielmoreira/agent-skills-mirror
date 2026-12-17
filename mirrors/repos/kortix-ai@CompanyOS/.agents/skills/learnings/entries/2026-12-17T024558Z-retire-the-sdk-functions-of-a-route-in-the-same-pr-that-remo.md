---
recorded: 2026-12-17T02:45:58Z
incident_date: 2026-12-17
---
# Retire the SDK functions of a route in the same PR that removes the route

**Rule:** When a PR removes an API route, it retires every `@kortix/sdk` function that calls the route in the same PR: the function keeps its export and throws `retiredEndpointError(...)`, and sends no request. A `@deprecated` tag on a function that still calls a 404 is not enough.

**Trigger surface:** Deleting or renaming a route in `apps/api/src`, regenerating `tests/spec/routes.generated.json`, or marking an SDK function `@deprecated` because its route is gone.

**Incident:** PR #14640 removed the `/v1/workspaces/:id/board/channels*` routes on 2026-12-16 and tagged the 7 SDK functions `@deprecated`, but they still called the routes. `packages/sdk/src/route-contract.test.ts` went red in the contract lanes on 2026-12-17 while v0.18.17 was being promoted. The pre-promote tripwires did not run that test, so the release needed a second fix PR (#14686) and a second Promote dispatch (about 30 min). No prod impact.

**Enforcement:** `packages/sdk/src/route-contract.test.ts` ("every path the SDK calls is served by the API"), now also in `scripts/pre-promote-tripwires.sh` as "sdk route contract" (about 1 s). Run it on the PR that removes the route.
