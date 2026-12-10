---
name: studio-hq-weekly-sweep
description: >-
  Runs the user-initiated weekly Studio HQ status sweep. Reviews Google Drive
  Projects folders, compares them to Neon Studio HQ missions, and updates
  commander notes / stages from observed Drive activity. Use when the user says
  weekly sweep, Studio HQ sweep, update Studio HQ status, or similar.
disable-model-invocation: true
category: cloud
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Studio HQ weekly sweep

User-initiated only. Do not schedule this unless the user explicitly asks to arm a loop.

## Goal

Keep Studio HQ missions aligned with the shared Google Drive `Projects` folder and report current status for every Studio HQ mission.

## Sources

1. Drive root Projects folder id: `1f2nq556vdiF0rmEDHQUTK087bZx0555t`
2. Canonical Drive map: `lib/studio-hq-drive-projects.ts`
3. Neon project id: `aged-sunset-60251442` (from `.cursor/project-connections.md`)
4. Dash Studio HQ track: `projects.track = 'studio_hq'`

## Workflow

1. Read `lib/studio-hq-drive-projects.ts` and `.cursor/project-connections.md`.
2. List Studio HQ rows from Neon:

```sql
select id, title, stage, summary, commander_notes, due_date, updated_at
from public.projects
where track = 'studio_hq'
order by title;
```

3. Open each Drive project folder (browser or HTTP listing). Capture:
   - top-level files and subfolders
   - newest visible modified date
   - short evidence notes (file names only; no secret contents)
4. Reconcile:
   - Drive folder with no Studio HQ row: create an intake mission (title matches Drive folder name; summary from the Drive map; commander notes include Drive URL and sweep date).
   - Studio HQ row with no Drive folder: flag as orphaned; do not delete.
   - Both exist: update `commander_notes` with a dated sweep block; change `stage` only when Drive evidence clearly supports it.
5. Preferred stage heuristics (conservative):
   - `active`: materials updated within ~60 days
   - `intake`: folder exists but little/no recent material
   - `blocked`: only if a note or filename explicitly signals a hold/stop
   - `complete`: only if the user says so or Drive evidence is explicit
6. Write Neon updates with `run_sql`. Keep notes factual. No invented operational status.
7. Reply with a compact status table: title, stage, last Drive activity, one-line status, actions taken.

## Commander notes format

Append or replace a single weekly block:

```text
Weekly sweep YYYY-MM-DD
Drive: <folder url>
Last visible activity: <date or unknown>
Evidence: <short file/folder list>
Status: <one sentence>
```

## Safety

- Do not commit secrets, tokens, or private document contents.
- Do not force-push or run destructive SQL.
- Do not auto-push unless the user asked for a code change that is complete and the auto-push skill applies.
- Ask before mass-deleting Studio HQ missions.

## Trigger phrases

- weekly sweep
- Studio HQ sweep
- update Studio HQ project status
- run the Drive project status review
