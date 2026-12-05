---
title: Calendar removal, step 2: drop the calendar tables
status: planned (Marko, 2026-12-04): step 1 (code removed, flag gone, routes 410) on branch flags-groups; step 2 waits for step 1 to be live in prod
owner: Marko
updated: 2026-12-04
---

# Calendar removal, step 2: drop the calendar tables

## Why there are two steps

Marko removed the Calendar feature (flag `calendar`) on 2026-12-04: it
overlapped Triggers, Loops and Goals, and external calendars come through the
Google Calendar connector. Step 1 deletes every reader and writer: API routes
(now `410` in `apps/api/src/routes/retired.ts`), CLI `kortix calendar`, the
`kortix-calendar` managed skill, the web page and the flag.

Step 1 does not drop the tables. Migrations run before the ECS rollout, so the
previous release still serves requests while the migration applies, and that
release reads the tables (ledger entry
`2026-10-28T152510Z-before-a-migration-drops-a-table-grep-the-live-release-for-e.md`).

## Step 2

Start only when the prod release that contains step 1 is live (check
`https://api.kortix.com/v1/health` for a version at or after it).

1. `git grep -n -E "calendar_items|calendar_comments|calendar_item_people"` at
   the live prod tag: no hit outside `packages/db`.
2. One migration (load the **migration** skill) that drops, schema-qualified,
   `kortix.calendar_item_people`, `kortix.calendar_comments` and
   `kortix.calendar_items`, in that order. Remove their Drizzle definitions in
   `packages/db/src/schema/kortix.ts` in the same PR.
3. Run the previous release's API against a worktree database (`--db`) with
   the tables dropped, and call `GET /v1/workspaces/:id/calendar`: it must
   answer `410`, not `500`.
4. Stored `experimental.calendar` overrides in `projects.metadata` stay inert;
   no data migration.
