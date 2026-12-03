---
title: EU data boundary
status: in progress (started 2026-12-02): the switch is on dev (#13515, #13521); models are allowed with a warning since 2026-12-03; hosting, workspace config and EU dictation wait for other work
owner: Dimitrije (decisions), agent sessions (build)
updated: 2026-12-03
---

# EU data boundary

## Problem

EU customers ask for a guarantee that their data stays in the EU, enforced by
the product, not a promise in a policy.

## What exists

One switch per account: `kortix.accounts.data_boundary = 'eu'`.

- Rule and status: `apps/api/src/accounts/data-boundary.ts`.
- Routes: `GET|PATCH /v1/accounts/:id/data-boundary` (`apps/api/src/accounts/core/data-boundary.ts`).
- SDK: `getAccountDataBoundary`, `setAccountDataBoundary`, `isDataBoundaryRefusal`, `kortix.accounts.dataBoundary`.
- CLI: `kortix accounts data-boundary [status|on|off]`.
- Web: Workspace settings → Settings → Security → EU data boundary.
- Contract: `tests/spec/end-to-end.md` EUDB-1..3, `tests/src/flows/data-boundary.flow.ts`.

While on, each refused feature answers `403 {code: "data_boundary", feature}`:
sandboxes outside the Platinum home region or on another provider
(`sandbox_region`, `sandbox_provider`), Composio/Pipedream (`connectors`),
chat channels (`channels`), web search and page fetch (`web_search`), and
dictation (`dictation`: a Kortix speech service in the US). Push
notifications are not sent. A session whose /workspace volume was recorded in
another region before the switch fails before the box create.

AI models are never refused (decision 2026-12-03). The status `models` part
reads `state: "depends"` with `DATA_BOUNDARY_MODELS_NOTICE`; the web provider
setup (`DataBoundaryModelsNotice`) and `kortix providers set|login|claude|custom`
show it as a warning.

Turning it on answers `409 data_boundary_blocked` while the account has Files
in a non-EU region, a connected chat channel, or a Composio/Pipedream
connection.

## The write guard (migration 20261202205151102)

Route checks give the clean 403. The database is the guarantee:

- A trigger on `connector_connections` (Composio/Pipedream, not revoked),
  `connectors` (`provider_type` changes to Composio/Pipedream while a live
  connection uses it: a kortix.yaml sync rewrites it in place),
  `chat_installs` (every channel writes this row first), `drives`
  (`platinum_volume_region` not NULL) and `session_sandboxes` (a non-archived
  row on another provider, or a `metadata.platinumRegion` that does not start
  with `eu`) raises SQLSTATE `KB001` while the switch is on. `http-errors.ts`
  answers it as 403 `data_boundary`.
- Session sandboxes outside the EU block the turn-on until their session is
  deleted (the row goes `archived`). That is why restart, resume, wake and
  in-place recovery need no boundary check: no such box exists once the
  switch is on. The `session_sandboxes` triggers run only when a row is or
  becomes non-EU (`WHEN` clause), never on an EU box's lease writes.
- The connection branch locks the connector row `FOR SHARE` by id, then reads
  its type. A filter on the type in the locking read skips the lock (the
  uncommitted new type is invisible), and a connector flip and a connection
  write pass each other. The DB suite race test fails without it.
- The trigger takes `FOR KEY SHARE` on the account row. The turn-on
  (`enableAccountDataBoundary`) holds `FOR UPDATE` from its blocker read to
  its write. A racing write lands before the read (409) or is refused.
- The blocker read includes `chat_installs` rows, so an install that is still
  writing its secrets blocks the switch.
- Proof: `apps/api/src/accounts/data-boundary.integration.test.ts`
  (`pnpm test -- --db-only <path>`). Its race tests fail without either lock.

A new feature that sends data outside the EU on its own needs a blocker AND
a trigger branch, not only a route check (Strix review of #13515: four routes
had no check).

## The switch itself

- Only a person changes it: a browser session (`jwt`) or the person's own
  PAT. Refused with 403 `person_only`: agent sessions, agent and bot
  workspace keys, `kortix_sa_` bearers (a custom account role can give one
  `account.write`), sandbox tokens, connected apps (`authType: oauth`).
- `blockers` go only to a caller who may change the switch: they name every
  drive, connector and session of the account.

## Models (llm-gateway/data-boundary.ts, dispatch.ts)

Every model and provider stays usable. Two rules keep an EU Bedrock setup in
the EU without refusing anything:

- Dispatch: under the switch, a bare id on an `eu-*` Bedrock key derives only
  the `eu.` profile, never `global.` (`bedrockProfilePrefixes`). An explicit
  `global.` id or a non-EU region is the customer's choice and is sent as set.
- Default: with an `eu-*` Bedrock key connected, a new session defaults to the
  newest model that stays in the EU (`euBoundaryDefault`,
  `providerFlagshipWhere`), ahead of the Kortix default. A configured default
  still wins.
- `dataBoundaryAllowsModel` keeps the fail-closed id rule (every two-letter
  prefix, `global.`, `apac.`, `us-gov.`, ARNs and paths count as outside the
  EU); it now picks the default only.

## Decisions (user)

1. Scope: per account. Workspaces are 1:1 with accounts, so a new workspace
   starts with the switch off.
2. Parts with no EU option are hard-blocked, never allowed by an admin.
3. ~~No Kortix-managed models under the boundary.~~ Replaced 2026-12-03: every
   model and provider is allowed, with a warning at setup ("it depends on how
   they configure"). Kortix models are allowed with the warning too.
4. Workspace config stays on GitHub until Config Volume ships; the status shows
   it as `open`.
5. Built in parallel with the Frankfurt region move.
6. Dictation (2026-12-03): refused while on, until an EU speech route exists.
   The chosen route is Mistral Voxtral on Mistral's EU endpoint, through
   Platinum Inference, for boundary workspaces only.
7. Subprocessors (2026-12-03): Inworld and Google (dictation and voice since
   2026-11-11) and Mistral added, effective 2027-01-09. Groq stays: OpenRouter
   may still route Kortix models to it.

## Open parts and follow-ups

- Kortix hosting: set `KORTIX_HOSTING_IN_EU=true` on prod once the API,
  database and file storage run in Frankfurt (region move plan). Until then the
  `hosting` part reads `open`.
- Workspace config: `workspace_config` reads `open` while the repository is on
  GitHub. Config Volume (`work/config-volume/`) removes it.
- Transactional email (SES region) and the Capture bucket follow the region
  move: they are deployment-level, not per account.
- EU dictation: Platinum route to Mistral Voxtral (`api.eu.mistral.ai`) with
  no non-EU fallback, live no earlier than 2027-01-09 (the Mistral row's
  effective date). Needs a Mistral account with billing, its DPA, zero data
  retention, and proof that the transcription model runs on the EU endpoint.
  Then dictation stops refusing boundary workspaces.
- Push notifications: hard-blocked. A content-free push would still send a
  device token to Expo/Apple/Google (outside the EU).
- The `us_region` flag is still listed for a boundary account (the registry's
  `available()` cannot see the account); turning it on answers 403.
- Marketing and the subprocessors page: claim "EU data boundary" only when
  `complete` can be true (both open parts closed).
