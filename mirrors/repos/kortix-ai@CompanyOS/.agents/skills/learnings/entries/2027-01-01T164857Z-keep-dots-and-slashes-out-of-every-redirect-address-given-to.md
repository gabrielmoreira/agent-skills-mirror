---
recorded: 2027-01-01T16:48:57Z
incident_date: 2027-01-01
---
# Keep dots and slashes out of every redirect address given to Supabase

**Rule:** Give Supabase a `redirectTo` whose state and params hold no `.` and no `/`. Redirect URL patterns treat both as separators that `*` never crosses. Keep the dotted web-handoff state (`createAuthCallbackState`) for addresses that go to Kortix web only. Test a changed callback address against the live server, not only against local config: `supabase/config.toml` allows `kortix://**`, a hosted project can be stricter.

**Trigger surface:** `apps/mobile/lib/auth/callback-redirect.ts`, `callback-state.ts`, a new query param on a `kortix://` callback, or an edit of Redirect URLs in Supabase.

**Incident:** PR #15074 put a PKCE challenge behind a `.` in the shared mobile callback state. Hosted Supabase then refused the address without an error and used its Site URL. Google sign-in ended on the web site inside the app's browser, and the app stayed signed out. Emailed sign-in and password reset links use the same address.

**Enforcement:** `apps/mobile/lib/auth/callback-redirect.test.ts` matches each address with the strict pattern. `apps/mobile/scripts/auth-redirect-check.mjs` starts and cancels a sign-in on the live server before every TestFlight build and stops the build on a refusal.
