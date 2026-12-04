---
recorded: 2026-12-03T23:10:16Z
incident_date: 2026-12-03
---
# Read the Supabase Auth config of every environment before calling an auth-email change live; the send-email hook is a hosted setting no deploy applies

**Rule:** An auth-email change in `apps/api/src/auth/send-email-hook/` reaches users only where that environment's Supabase project has `hook_send_email_enabled=true`. No deploy, promote or Terraform run sets it. Before you call an auth-email fix live in an environment, read `GET https://api.supabase.com/v1/projects/<ref>/config/auth` for that project and check `hook_send_email_enabled` and `hook_send_email_uri`. When you enable the hook, send the `smtp_*` fields (with `smtp_pass`) in the same PATCH: a PATCH with only the `hook_send_email_*` fields sets every `smtp_*` field to null. A later rollback (`hook_send_email_enabled=false`) then lands on Supabase's built-in sender, which allows 2 emails an hour.

**Trigger surface:** changing `apps/api/src/auth/send-email-hook/`, `supabase/templates/*.html` or the auth email copy; moving or re-creating a Supabase project (a copied Auth config skips the `hook_send_email_*` keys); answering "the emails look different on prod".

**Incident:** 2026-12-03. The hook was enabled on dev and staging in 2026-08, never on prod. Prod kept sending the hand-pasted dashboard templates: links to `.ConfirmationURL` (spent by a mail scanner's GET), no code in the signup email, a logo hosted on a Supabase project scheduled for deletion. v0.16.12 shipped the scanner fix (PR #13561, PR #13565) to the prod API, but prod email did not use it until the hook was enabled on prod at 23:08Z the same day. The re-created dev project had the hook on and every `smtp_*` field null, so it had no SMTP fallback.

**Enforcement:** none yet. To build: a post-deploy step in `deploy-prod.yml` and `deploy-staging.yml` that reads the Auth config with a Supabase Management API token, and fails when `hook_send_email_enabled` is false or `hook_send_email_uri` is not that environment's API host. CI has no Supabase Management API token today.
