---
recorded: 2026-12-19T01:52:58Z
incident_date: 2026-12-18
---
# Replace an App machine that fails its wake, and log why; never retry the same machine behind a starting page

**Rule:** When an on-demand App's wake fails (provider start, `kortix-appd` bootstrap, or readiness), log the reason and queue a replacement machine of the same release (`enqueueCurrentAppRuntime(..., { replaceFailedMachine: true })`). Never answer only with the "starting" page: that page re-polls, and every poll retries the same broken machine.

**Trigger surface:** Changing `ensureAppRuntimeRunning`, `proxyRunningApp`, `fetchWithRecovery`, `hosting.waitUntilReady`, or any catch that turns an App wake error into a status page.

**Incident:** A self-hosted customer's on-demand App (1 GB volume, 12 h idle stop) showed the starting page for 6 days. Every wake started the VM, but `kortix-appd` never reported ready within 120 s. The proxy catch logged nothing. A failed wake set the row to `stopped` and left the VM running, so each poll (Platinum audit: `exec kortix-appd --daemon` every ~124 s) hit the same machine. A manual `kortix apps rollback` created a fresh machine, which was ready in 12 s. The fault inside the old machine is unknown: the machine and its logs were deleted with the rollback. Fix #14798. On dev, an App whose machine was broken the same way served again ~4 min after the first visit, through system redeploys.

**Enforcement:** `apps/api/src/apps/public-proxy.integration.test.ts` "a wake that never gets ready queues one replacement machine of the same release". Each failed wake also logs `[apps] App wake failed; queueing a replacement machine`.
