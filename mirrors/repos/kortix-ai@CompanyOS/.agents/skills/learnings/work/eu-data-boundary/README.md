---
title: EU data boundary
status: in progress (started 2026-12-02): every part through #13641 is in prod v0.17.0 (2026-12-04); only sandboxes, Files and Composio are enforced, and a new workspace can start with it on; next: EU dictation (Platinum + Mistral) and EU web search (Staan); hosting and workspace config wait for other work
owner: Dimitrije (decisions), agent sessions (build)
updated: 2026-12-04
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
- Web: Workspace settings → General → Compliance → EU data boundary (one
  box: the switch, what blocks it, where each part's data goes).
- Create: **Keep this workspace's data in the EU** on the new-workspace form
  (unchecked by default, managed config only), `data_boundary: 'eu'` on
  `POST /v1/workspaces` and `/v1/projects/provision`,
  `kortix workspaces create <name> --eu-data-boundary`.
- Contract: `tests/spec/end-to-end.md` EUDB-1..5, `tests/src/flows/data-boundary.flow.ts`.

While on, each refused feature answers `403 {code: "data_boundary", feature}`:
sandboxes outside the Platinum home region or on another provider
(`sandbox_region`, `sandbox_provider`) and Composio (`connectors`).
A session whose /workspace volume was recorded in another region before the
switch fails before the box create.

Still allowed, status `state: "depends"` (decision 2026-12-04): AI models,
chat channels, web search and page fetch, dictation and push notifications.
Their data passes through services in the United States. The `channels`,
`web_search` and `dictation` feature ids stay in `DataBoundaryFeature` for
older clients; no route answers them any more.

AI models are never refused (decision 2026-12-03). The status `models` part
reads `state: "depends"` with `DATA_BOUNDARY_MODELS_NOTICE`; the web provider
setup (`DataBoundaryModelsNotice`) and `kortix providers set|login|claude|custom`
show it as a warning.

Turning it on answers `409 data_boundary_blocked` while the account has Files
in a non-EU region, a session sandbox outside the EU, or a Composio
connection.

A new workspace can start with it on: `startInsideDataBoundary`
(`apps/api/src/projects/provision-core.ts`) sets it on the new account before
the drive, the volumes or a sandbox exist, so they are created in the EU even
where the deployment defaults to the US region (dev). It audits
`account.data_boundary.enable`. The GitHub repository source does not offer
it: that config lives on GitHub in the US.

## The write guard (migration 20261202205151102)

Route checks give the clean 403. The database is the guarantee:

- A trigger on `connector_connections` (Composio, not revoked),
  `connectors` (`provider_type` changes to Composio while a live
  connection uses it: a kortix.yaml sync rewrites it in place),
  `chat_installs` (dropped by 20261203230619826_data_boundary_allow_channels:
  channels are allowed since 2026-12-04), `drives`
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
- `blockers` go only to a caller who may change the switch. They name each
  drive and connector (a connector by its display name). The `sandbox` blocker
  gives a `count` and the places, never a session id or title: a title can
  summarize a private conversation.
- The turn-on is a hard block: the API answers 409 `data_boundary_blocked`,
  the DB guard refuses new blocker rows while it is on, and the web switch is
  disabled while anything is listed.
- `POST /accounts/:id/data-boundary/delete-sessions`
  (`data-boundary-sessions.ts`) clears the `sandbox` blocker. It runs each
  session through `deleteSession` (restorable 30 days from Recently deleted),
  at most 200 per call, 4 at a time. Same gate as the switch; per session:
  workspace access for sessions (`authorizeProjectAccess`), then manager
  standing (`project.members.manage`) or a session the caller sees and owns.
  Ownership alone never deletes (Strix, #13576). A manager deletes a private
  session unseen: the owner can restore it for 30 days. Web:
  **Delete sessions** on the blocker row. CLI: `kortix accounts data-boundary
  delete-sessions --yes`.
- A restore keeps that promise while the switch is on
  (`restore-session.ts`). The guard refuses an archived row brought back
  outside the EU, so a Platinum row loses its region, and a row of another
  provider is replaced by a retired Platinum row with the same id. The next
  open (`allocateRuntimeOnOpen`) starts every box of a boundary account on
  Platinum and records it on the session: a stored `daytona` is the old box's,
  not a choice. A retired row (a restored session) holds no box and is not a
  `sandbox` blocker.
- A session on a /workspace volume outside the EU is a `sandbox` blocker
  while it is not deleted, also after its idle box was retired: every box of
  the session starts in the volume's region (`applyWorkspaceVolume`). With
  the switch on, its restore answers 403 `data_boundary` (`sandbox_region`)
  instead of leaving a session that cannot start. It restores while the
  switch is off. Found on dev 2026-12-03: the restore passed and the start
  failed with the boundary refusal. The database refuses such a
  `project_sessions` row while the switch is on, new or brought back from
  deleted (migration 20261203190232184): POST /sessions opens the volume
  before it writes the row, so a create in flight at the turn-on is refused
  at the row (Strix, #13601).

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
6. Dictation (2026-12-03): refused while on, until an EU speech route exists
   (replaced by decision 10: allowed through the US).
   The chosen route is Mistral Voxtral on Mistral's EU endpoint, through
   Platinum Inference, for boundary workspaces only.
7. Subprocessors (2026-12-03): Inworld and Google (dictation and voice since
   2026-11-11) and Mistral added, effective 2027-01-09. Groq stays: OpenRouter
   may still route Kortix models to it.
8. Blockers (2026-12-03, a teammate asked for a hard "remove first" block):
   models keep the warning (decision 3). Old sessions with a non-EU sandbox
   are deleted in one action, through the normal session delete, so each stays
   restorable for 30 days.
9. Dictation (2026-12-03): not paused for Inworld and Google before
   2027-01-09; their rows stay effective 2027-01-09.
10. Scope narrowed (2026-12-04): "slack and teams and other stuff should be
    enabled if users are using them". Channels, web search, dictation and push
    work while on, through the US, shown as `depends`. A connected channel no
    longer blocks the turn-on. Composio stays refused.
11. Setup (2026-12-04): a checkbox on the new-workspace form, unchecked by
    default, shown to everyone.
12. Wording (2026-12-04, after v0.17.0 reached prod): with the switch off,
    **Sandboxes and files** shows where they are now (`in_eu` on an EU home
    region unless a blocker lists one or the `us_region` flag starts new
    sessions in the US), not what could happen. The status names Composio
    only: Kortix removed Pipedream (2026-12-04, see `../pipedream-removal/`).
    Channels say the connected service decides where
    messages are kept; Kortix email inboxes (Resend) and phone numbers
    (Telnyx) are in the US. Push says it means the mobile app, which reaches
    phones through Apple and Google (and Expo); browser pushes are end-to-end
    encrypted (RFC 8291).
13. Dictation route (2026-12-04): through Platinum Inference, as planned in
    decision 6 (KRTX-5386), not a direct call from the Kortix API.
14. Web search (2026-12-04): Staan (European Perspective, Paris; own index,
    OVHcloud France; Search, Search for AI, and Fetch for URLs) for boundary
    workspaces. Needs an account, its DPA (on request), EU-only routing with
    the US fallback off, and a subprocessor row (37 days' notice) before any
    customer query goes to it.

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
  Then the `dictation` part can read `in_eu` for boundary workspaces.
- EU web search: Staan, for boundary workspaces only (decision 14). Steps:
  account and DPA (a person), confirm EU-only routing turns off the US
  fallback named in its privacy policy, add the subprocessor row, then route
  `/v1/router/{tavily,serper,firecrawl}` to Staan's Search and Fetch for a
  boundary account, live from the row's effective date. Then `web_search`
  reads `in_eu` for boundary workspaces.
- Mobile and the CLI-authorize inline create do not offer the setup option
  yet; their workspaces turn it on in Security.
- Files outside the EU: no user surface moves or deletes the Files drive.
  Decision (2026-12-03): the blocker tells the customer to contact
  support@kortix.com, and the web card's **Contact us** opens that email with
  the account id. Only workspaces whose region was `us` (before 2026-12-04:
  the `us_region` flag) have one. Support runbook, as run on dev on 2026-12-03:
  1. Find the drive: `select drive_id, name, platinum_volume_region from
     kortix.drives where account_id = '<account_id>' and
     platinum_volume_region is not null`.
  2. Dry run: `npx dotenvx run -f apps/api/.env.<env> -- bun run
     apps/api/scripts/move-drives-region.ts move --env <env> --to home
     --drive <drive_id>` (`--env` must match INTERNAL_KORTIX_ENV).
  3. The same command with `--apply`. It prints `moved=1`.
  4. Nothing to switch: Files decide the workspace region, so it reads `eu`
     once they moved (`GET /v1/workspaces/:id/region`); the `us_region` flag
     ("US sandboxes") reads the region choice (`work/workspace-regions/`).
  5. Tell the customer to reload the Security page; sessions still in the US
     are deleted there with **Delete sessions**.
- Deleted sessions keep their /workspace volume outside the EU for the 30-day
  trash window, also with the switch on (the purge deletes it). Open
  question: delete those volumes at once for a boundary account, and restore
  such a session with an empty /workspace in the EU?
- Resolved 2026-12-04: the `us_region` flag ("US sandboxes") writes the
  workspace region through the region rules; for a boundary account turning
  it on answers 403 `data_boundary`.
- Marketing and the subprocessors page: claim "EU data boundary" only when
  `complete` can be true (both open parts closed).
