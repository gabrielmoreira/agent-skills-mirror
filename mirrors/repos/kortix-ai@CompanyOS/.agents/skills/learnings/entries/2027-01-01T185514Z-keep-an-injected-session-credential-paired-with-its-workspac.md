---
recorded: 2027-01-01T18:55:14Z
incident_date: 2027-01-01
---
# Keep an injected session credential paired with its workspace

**Rule:** When connector context resolves to the injected session credential, target its injected workspace, not a checkout link or ambient workspace alias. Reject an explicit different workspace before sending a request.

**Trigger surface:** Resolving CLI connector calls and management commands inside linked product checkouts.

**Incident:** A worker entered a foreign linked checkout and the CLI paired its session token with that checkout's workspace. The server correctly refused the request, preventing the worker's status update.

**Enforcement:** `apps/cli/src/__tests__/connectors-workspace-pin.blackbox.test.ts` runs real CLI subprocesses against a synthetic HTTP server across plain, Git-linked and legacy-linked directories, and checks explicit denial and separately authenticated host selection.
