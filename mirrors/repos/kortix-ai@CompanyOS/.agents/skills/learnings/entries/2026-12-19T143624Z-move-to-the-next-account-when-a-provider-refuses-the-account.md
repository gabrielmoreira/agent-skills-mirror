---
recorded: 2026-12-19T14:36:24Z
incident_date: 2026-12-18
---
# Move to the next account when a provider refuses the account, not the request, and never rank an account by usage it cannot report

**Rule:** In an account pool, classify a provider error by what it refuses. An
error about the ACCOUNT (its plan ended, it lacks the model, its login is
refused) goes to the next account and is stored on the account; only an error
about the REQUEST is final. Match the provider's exact sentence, because both
arrive as a plain `400`. Rank a refused account last for a while: an account
that serves nothing reports no usage, so "least used first" makes it the first
choice for every new session.

**Trigger surface:** Adding a provider or a subscription login to the LLM
gateway; changing `peerTakesOver`, `routeAccounts` or the fallback chain;
handling a new provider status code; choosing a workspace fallback model.

**Incident:** 2026-12-18 18:03Z to 2026-12-19 14:24Z, production, one workspace
with three shared ChatGPT accounts. OpenAI began to answer every model on one
account with `400 "The '<model>' model is not supported when using Codex with a
ChatGPT account."`. The gateway moved accounts only on a `429` or a `401`, so
the `400` ended the run. The account showed 0% used: new sessions started on
it, stayed pinned to it, and the Models page showed it as healthy. About 2,600
requests failed while another account of the same pool had more than half of
its week left. The workspace's only fallback model was the refused model
itself, so the fallback chain had nothing to try. No alert fired: a person
reported one failed run. Pausing the account in Models stopped it.

**Enforcement:** `packages/llm-gateway/src/pipeline/dispatch.test.ts` ("a ChatGPT
account that refuses the model"), `packages/llm-gateway/src/pipeline/images.test.ts`,
`apps/api/src/secrets/account-routing.test.ts` ("an account that refused the
model goes last, never nowhere") and
`apps/api/src/__tests__/integration-unattended-gateway-codex.test.ts`. None yet
for detection: an alert on one pooled account whose requests all fail while its
peers serve.
