---
recorded: 2026-12-03T14:04:43Z
incident_date: 2026-11-30
---
# Never spend an emailed auth token on a GET; link every auth email to a page whose button POSTs it

**Rule:** No URL in an auth email may verify its token on GET. Every link goes to the web app's `/auth/email-link` page. The page renders a Continue button and spends nothing. Only the button's same-origin POST verifies the token hash. `/auth/callback`, `/auth/mobile/callback` and `/auth/confirm` forward any GET that carries a token hash to the page. Never link an email to GoTrue's `/auth/v1/verify` or to `.ConfirmationURL`. Build the page URL from the API's `FRONTEND_URL`, never from the hook's `site_url`: hosted GoTrue sends its own `https://<ref>.supabase.co` there (the first dev deploy of this fix mailed links to that host).

**Trigger surface:** `apps/api/src/auth/send-email-hook/` (the link builder for every deployed environment), `supabase/templates/*.html` (local and SMTP-only self-host), `apps/web/src/lib/auth/email-link.ts`, the GET handlers of `apps/web/src/app/(auth)/auth/*`, and any new email that carries a sign-in, signup, recovery, invite or email-change token.

**Incident:** 2026-11-30 to 2026-12-03, prod. A customer on a Microsoft 365 company mailbox could never sign in or sign up: every code they typed answered "Invalid code". The mail scanner opened every email link 18 to 54 s after the send. The link pointed to GoTrue's verify URL, so that GET spent the token. The 6-digit code in the same email is the same GoTrue token, so it then failed with `403 otp_expired`. Prod showed 7 of 7 sends spent with an auth code that was never exchanged and 0 sessions. Reproduced locally: GET of the link → `303`, then the typed code → `403 otp_expired`. 18 prod users in 60 days had 2 or more spent links and 0 sessions, 4 of them on company domains. Offering the code as well as the link was never a fix: the code and the link are one token.

**Enforcement:** `apps/api/src/auth/send-email-hook/payload.test.ts` (every action type links to `/auth/email-link`, never `/auth/v1/verify`); `apps/web/src/app/(auth)/auth/callback/route.test.ts` and `mobile/callback/route.test.ts` (a GET with a token hash calls neither `verifyOtp` nor `exchangeCodeForSession`; only the same-origin POST verifies); `supabase/templates/templates_test.go` (no template names `.ConfirmationURL`; every link is the page).
