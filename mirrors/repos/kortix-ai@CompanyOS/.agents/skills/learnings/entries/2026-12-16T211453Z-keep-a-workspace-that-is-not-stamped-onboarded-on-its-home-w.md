---
recorded: 2026-12-16T21:14:53Z
incident_date: 2026-12-16
---
# Keep a workspace that is not stamped onboarded on its home when you change where a workspace opens

**Rule:** A workspace without `metadata.onboarding_completed_at` opens on its home, `/workspaces/<id>`. Its setup wizard runs there, and the wizard ends on the signup-trial card. Any new landing (Review, a space, a redirect) applies only after the stamp.

**Trigger surface:** Changing `resolveHomeLanding` (`apps/web/src/app/[locale]/(app)/workspaces/[id]/home-landing.ts`), the redirect in that route's `page.tsx`, or any default page a workspace opens on.

**Incident:** PR #14616 made Review the home of every workspace, so new workspaces opened on `/review` too. It shipped in v0.18.16 (prod 2026-12-16 04:45Z). In prod PostHog, of people who answered the sign-up questions, 67 of 69 saw the setup before that release. After it, 12 of 26 saw the setup. Cards added fell from 19 of 69 to 3 of 26. Fixed on dev by PR #14677.

**Enforcement:** `home-landing.test.ts` ("a workspace still in its setup stays on its home"). The browser journey `tests/e2e/specs/50-onboarding-chat.spec.ts` expects the wizard on `/workspaces/<id>`. It did not run for v0.18.16: the release browser lanes are off until the repository variable `RELEASE_BROWSER_LANES` is `on` (off since 2026-10-28).
