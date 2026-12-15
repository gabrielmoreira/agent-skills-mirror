---
recorded: 2026-12-14T17:40:28Z
incident_date: 2026-12-14
---
# When a token rule for sessions changes, test it on a key that has no session: a bot's key names a service account too

**Rule:** A rule about "a token that names its own service account" must also ask whether the token belongs to a session. Agent runs and workspace keys both name a service account. Only a run of an agent gets the agent's default ceiling. A key holds its bound roles and nothing else.

**Trigger surface:** `apps/api/src/iam/agent-principal.ts` (`tokenNamesItsAgent`), `iam/actor.ts` (`tokenCredential`), and any new branch on `agentPrincipal` or `serviceAccountKey`.

**Near-miss:** 2026-12-14, on `dev` only, found before a release carried it. A change made unattended runs act as their agent, decided by `user_id = service_account_id`. A bot's key has the same two columns. A bot with a role kept its rights, so no check on the PR failed. A bot whose last role was removed or had expired went from no rights to the default ceiling of an agent: it read files and secrets and invited people.

**Enforcement:** `apps/api/src/__tests__/integration-bot-key-principal.test.ts` mints a bot's key through the key route and asks over HTTP with a role, with the role removed and with the role expired.
