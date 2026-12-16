---
recorded: 2026-12-15T13:29:30Z
incident_date: 2026-12-15
---
# Delete an object-store tree with a full listing, never a folder walk: Platinum's volume S3 lists emptied folders forever

**Rule:** To delete everything under a prefix on the S3 storage backend, list the tree without a delimiter and delete what it names until a full pass finds nothing, then delete the folder keys deepest first (`BucketStorage.removeTree`). Never walk one-level listings until they come back empty. Platinum's volume S3 has real folders: with delimiter `/` it lists every folder, empty too, and deleting the files leaves the folder in place. Follow a truncated page even when it holds no keys: Platinum ends a page after 1,000 folder listings.

**Trigger surface:** Account erasure, session-file purge, or any cleanup that deletes a prefix through `apps/api/src/object-store/bucket-storage.ts`; moving a bucket to `KORTIX_STORAGE_BACKEND=s3`; adding an S3-compatible store.

**Incident:** 2026-12-15, staging on v0.18.15 with session files on Platinum's volume S3. `DELETE /v1/account/delete-immediately` answered 500 on every retry for an account with session files: the files were gone, the emptied `<project_id>/<session_id>/` folder still listed, and the folder walk in `session-attachments.ts` stopped with "Could not delete the session files of project <project_id>". Supabase Storage and AWS S3 drop an empty folder from the listing, so no test saw it. Fixed in PR #14607.

**Enforcement:** `apps/api/src/projects/lib/session-attachments.test.ts` ("on an S3 store whose folders are real") and `apps/api/src/object-store/bucket-storage.test.ts` ("removeTree on a store whose folders are real") run the S3 backend against `src/__tests__/helpers/fake-folder-s3.ts`, which keeps emptied folders and ends a page early, as Platinum does.
