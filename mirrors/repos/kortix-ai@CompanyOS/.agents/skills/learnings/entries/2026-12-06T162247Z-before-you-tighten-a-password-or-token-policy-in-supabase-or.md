---
recorded: 2026-12-06T16:22:47Z
incident_date: 2026-12-05
---
# Before you tighten a password or token policy in Supabase or elsewhere, find every caller that reads the refusal status, and ship the copy for the new refusal in the same change.

**Rule:** Before you tighten a password, token or input policy at a provider (Supabase Auth, Stripe, a vendor API), search the code for every caller that maps that provider's error status, and add copy for the new refusal in the same change. A status such as 422 can carry more than one meaning.

**Trigger surface:** Changing Supabase Auth settings (password length, breached-password check, rate limits), a vendor validation setting, or any provider error a form maps to copy.

**Incident:** 2026-12-05. For CASA 1.1.1, prod Supabase Auth started to require 8 characters and to refuse passwords in the HaveIBeenPwned corpus. Supabase answers both with `422 weak_password`. The web sign-up action treated every 422 as "account already exists", so a new user with such a password saw "An account with this email already exists" and the form switched to sign-in. 1 of 6 prod sign-ups that day hit it. Fixed by #13867 (v0.18.0): the reason is shown, and sign-up and reset check 8 characters.

**Enforcement:** `apps/web/src/lib/auth/unified-auth-flow.test.ts` (`authWeakPasswordCopy`) fails if a weak-password refusal loses its copy. None yet for other provider settings.
