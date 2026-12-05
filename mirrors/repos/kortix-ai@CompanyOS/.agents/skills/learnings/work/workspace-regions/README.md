---
title: Workspace regions dictate every data plane (API, database, storage)
status: parked, intent only (Marko, 2026-12-04)
owner: unassigned
updated: 2026-12-04
---

# Workspace regions dictate every data plane

## Intent (Marko, 2026-12-04)

"In the future EU/US region should dictate also the API server & DB … have
proper region boundaries. Today we are EU first, with US services opt-in for
highly critical data like sandboxes and volumes. Switching between regions is
always tricky." Follow-up (same day): "i mean ensure better ux/ui": a
region move must be a designed product flow, not a support email. Later the
same evening: today the UI shows only the opt-in it really is, the feature
flag `us_region` "US sandboxes" (off = Europe), with the region lock and the
EU boundary enforced on its toggle; "in the future we should add proper
region control between the 2 perfectly".

## What exists today

- The workspace region (`eu` | `us`), branch `sandbox-region` (2026-12-04): the
  feature flag `us_region` "US sandboxes", `GET|PATCH /v1/workspaces/:id/region`,
  `region` on a create, `kortix workspaces region`. Rules: `apps/api/src/projects/workspace-region.ts`;
  placement: `apps/api/src/platform/services/sandbox-region.ts`.
- It places only the Platinum sandboxes and volumes (Files, config volume,
  /workspace volumes). The API, the database, the archives (S3) and the LLM
  gateway run in the home deployment, whatever the region says.
- It changes only until the workspace has Files or sessions. A move after that
  is support-run: `apps/api/scripts/move-drives-region.ts` copies Files; no
  tool moves sessions, the config volume or archives.
- The EU data boundary (`work/eu-data-boundary/`) keeps a whole account in
  `eu` and names the parts that are still outside the EU (`hosting` waits for
  the Frankfurt move: `KORTIX_HOSTING_IN_EU`).

## Open decisions

- D1 Topology: one control plane with regional data planes (API + database +
  storage per region, a global directory of workspaces → region), or fully
  separate regional stacks (separate sign-in, separate billing).
- D2 Identity: one global auth (Supabase) across regions, or one per region. A
  person in workspaces of both regions must sign in once.
- D3 Routing: how a client reaches the workspace's region (a regional API host
  from the workspace record, or a global edge that forwards). SDK, CLI, mobile
  and web all resolve it.
- D4 Cross-region data: what stays global (accounts, billing, the workspace
  directory, audit of operators) and what is regional (sessions, transcripts,
  secrets, connectors, Drive, gateway logs).
- D5 Region switching: a full move (database rows, volumes, archives, secrets)
  as a product action with a read-only window, or support-run only.
- D6 Defaults: EU first; which customers get US, and whether US stays opt-in.

## How to pick it up

1. Get Marko's answers to D1, D2 and D6.
2. Read `work/eu-data-boundary/README.md` (what "in the EU" covers today) and
   `infra/GITOPS.md` (deployments, regions).
3. Inventory every table and store by D4 before any design.
