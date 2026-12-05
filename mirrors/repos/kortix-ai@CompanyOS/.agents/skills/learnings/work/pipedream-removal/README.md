---
title: Pipedream removal
status: step 1 (code) in PR #13725 into dev; step 2 (DB migration) waits until step 1 runs in prod, tracked in Linear KRTX-5431
owner: Dimitrije (decisions), agent sessions (build)
updated: 2026-12-04
---

# Pipedream removal

## Problem

Kortix no longer uses Pipedream. Cloud has had no Pipedream keys since #12433,
so every Pipedream connector already failed (no successful call since
2026-09-14). The code, the docs, the SDK names, the subprocessor row and the
`connector_provider` enum value stayed. Decision (2026-12-03): remove it
completely.

## Decisions (2026-12-03)

1. Delete the Pipedream rows. An old `kortix.yaml` entry with
   `provider: pipedream` stays valid: readers drop it with the warning
   `connector-pipedream` (`packages/manifest-schema/src/deprecations.ts`), and
   `kortix validate --fix` deletes it. A sync never fails on it.
2. The SDK removes every Pipedream name with no alias: a breaking change, so the
   release that carries it is a minor bump (0.x). The two connection functions
   that only had a Pipedream name are `connectionConnect` and
   `connectionFinalize`.
3. Pipedream, Inc. leaves the subprocessor list. A removal needs no notice.

## Step 1: code (this branch)

- API: the Pipedream routes (apps, sections, webhook), the connect and gateway
  branches and the `PIPEDREAM_*` config are gone. A leftover `pipedream` row
  reads as absent (`isRetiredProvider`, `apps/api/src/connectors/retired-provider.ts`): the connector list, the agent catalogue, the accounts list, config, the gateway and session bindings skip it.
- The next sync of a workspace prunes its Pipedream rows: the reader drops the
  entries, so the rows are not desired. A row a session binds is disabled, not
  deleted (`apps/api/src/connectors/sync.ts`, the `removed` loop), because
  `project_session_connector_bindings` references connectors `ON DELETE RESTRICT`.
- The Drizzle enum keeps `pipedream`: old API tasks still write it during the
  rollout of the release.

## Step 2: the migration (after step 1 runs in prod)

Do not ship it in the same release as step 1: during that rollout, old tasks
still insert `pipedream` rows.

1. Measure on prod (read-only) what the syncs left:
   ```sql
   select count(*) as connectors,
          count(*) filter (where b.connector_id is not null) as bound
   from kortix.connectors c
   left join (select distinct connector_id from kortix.project_session_connector_bindings) b
     using (connector_id)
   where c.provider_type::text = 'pipedream';
   ```
   2026-12-03 baseline before step 1: 2,666 rows in 1,438 workspaces, 2,528 of
   them synced in the last 7 days.
2. Few rows left (hundreds at most): delete them in the migration with a
   `-- backfill-safe:` note that gives the measured count. Many rows: delete
   them first in a batched `.concurrent.ts` pass (the `migration` skill), then
   the migration below.
3. The migration, after the pattern of
   `20261026234937857_remove_connector_provider_shopify.sql`:
   - delete the bindings of `pipedream` connectors, then the connectors
     (connections, credentials, actions, policies and approvals cascade);
   - drop the trigger `refuse_outside_data_boundary` on `kortix.connectors`
     (its `WHEN` clause names `provider_type`, so the column type cannot change
     while it exists);
   - change `provider_type` to `text`, recreate `kortix.connector_provider`
     without `pipedream`, change the column back;
   - recreate the trigger with `NEW.provider_type = 'composio'`, and
     `CREATE OR REPLACE` `refuse_write_outside_data_boundary()` with
     `connector_type <> 'composio'` (the trigger comes from
     `20261202205151102_data_boundary_write_guard.sql`; the current function
     body is in `20261203230619826_data_boundary_allow_channels.sql`);
   - annotate `-- mixed-version-safe:`: no released code writes `pipedream`.
4. Remove `'pipedream'` from `connectorProviderEnum`
   (`packages/db/src/schema/kortix.ts`), run `pnpm migrate:generate` only for
   the snapshot, delete `isRetiredProvider` and its callers, and update
   `packages/db/scripts/verify-live-schema.test.ts`.
5. Prove it: `pnpm test -- --db-only data-boundary` and the migration tests;
   apply on the worktree DB; read the enum back with
   `select enum_range(null::kortix.connector_provider)`.

## Kept on purpose

- Applied migrations and Drizzle snapshots (immutable).
- The `connector-pipedream` deprecation, its tests and the deprecated branch in
  the public JSON Schema: old files keep validating.
- `REMOVED_PIPEDREAM_EXPORTS` in `packages/sdk/src/deprecated-exports.test.ts`:
  it fails if a removed name comes back.
- Ledger entries in `entries/` (append-only).
- The hosted Pipedream MCP URL in `apps/api/src/connectors/one-click-mcp.json`:
  a third-party MCP server a user can add like any other.

## Open

- Data Pipedream holds on its side (the project and its connected accounts).
  Deleting it is a vendor-side action that cannot be undone: it needs the
  owner's decision.
