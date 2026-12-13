---
recorded: 2026-12-13T02:03:54Z
incident_date: 2026-12-12
---
# Never free a personal folder name while its files remain; derive fallback names from a form no user input can produce

**Rule:** A personal folder name stays taken as long as any record of it exists: a grant row of anyone, the audit trail, or the folder on the volume. Removing a person never deletes the grant that marks their own folder; ownership passes to a workspace owner instead. Every candidate name passes the same database check, and a fallback name uses a character the name sanitizer can never emit (`~`), so no email handle can produce it.

**Trigger surface:** Code that deletes project-scope role assignments on member removal, code that picks a `/Users/<name>` folder name (`freePersonalFolderName`, `ensurePersonalFolder` in `apps/api/src/drives/service.ts`), and any reader that resolves "the member's personal folder".

**Incident:** On 2026-12-12, work on the Drive-style access plan (task A2.15) found that since PR #9472 (2026-10-10) removing a member deleted their own-folder grant before the hand-over to an owner ran. Nobody could open the folder, and the next person whose email handle produced the same name was given `/Users/<name>` and the files in it. The bug did not depend on any feature flag, so it existed in production. Synthetic HTTP tests and a real Platinum volume reproduced it. A security review of the fix (PR #14433) then found that the storage-error fallback `<name>-<user id>` skipped the taken check, and a crafted email handle could match it. The count of affected production folders was not measured when this entry was written; the read-only aggregate query and a dry-run backfill script (`apps/api/scripts/offboard-folder-backfill.ts`) ship with the fix.

**Enforcement:** `integration-offboard-member.test.ts` (removal keeps the own-folder grant and hands it to an owner), `integration-offboard-dm-folder.test.ts`, `integration-personal-folder-name-reuse.test.ts` (a removed member's name, a name held only in the audit trail or on the volume, a squatter on `<victim>-<victim id>` under a storage error and under the lookup cap, and no handle producing `~`), and the backfill suite. Each failed before the fix.
