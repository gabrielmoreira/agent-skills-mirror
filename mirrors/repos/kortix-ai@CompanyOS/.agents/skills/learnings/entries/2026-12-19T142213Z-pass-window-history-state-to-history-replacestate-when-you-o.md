---
recorded: 2026-12-19T14:22:13Z
incident_date: 2026-12-14
---
# Pass window.history.state to history.replaceState when you only clean a URL: a bare state drops the navigation in flight

**Rule:** To remove a query parameter from the current URL, call
`window.history.replaceState(window.history.state, '', url)`. Next.js patches
`replaceState`: a call without Next's own state (`{}`, `null`) counts as a
navigation and discards the `router.push` or `router.replace` that is still
loading. Pass a bare state only when `useSearchParams` must follow the change
at once, and never from code that can run while a page redirects. A page that
shows only a loader while it redirects sends the redirect again until it
unmounts.

**Trigger surface:** Cleaning a marker parameter (`auth_event`, `signup_trial`,
a notification id) out of the URL, above all from a global component or after
an awaited promise; a page whose whole body is one `router.replace`.

**Incident:** 2026-12-14 to 2026-12-19, production. The auth event tracker began
to remove `auth_event` after the analytics library had loaded, not at once. A
new account landed on `/settings/billing`, which redirects to `/workspaces` and
shows a loader until then. When the cleanup ran during that redirect, Next
dropped it and the new person stayed on the loader until they reloaded. On dev,
with 1 s more on the route request, 4 of 4 loads stayed there; after the fix 0
of 16 loads in the same conditions did. No error was logged anywhere: product
analytics showed it as sign-ups whose last page was `/settings/billing`.

**Enforcement:** `apps/web/src/components/analytics/auth-event-tracker.test.tsx`
(the cleanup keeps Next's history state),
`apps/web/src/app/[locale]/(app)/settings/[tab]/page.test.tsx` ("a dropped
redirect is sent again until the page goes") and
`apps/web/src/app/(auth)/auth/callback/signup-destination.test.ts` (a person
with no workspace lands on the chooser with no hop through billing). None yet
for other callers: a lint that flags `history.replaceState` with a literal
state.
