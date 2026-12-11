---
recorded: 2026-12-10T12:41:36Z
incident_date: 2026-12-08
---
# A flag-gated launch is not done until the flag is on in prod and a new user went through it: name the flip, its owner and its date in the PR

**Rule:** When a feature ships behind an env flag that defaults to off, the PR names who sets the flag in each env's Secrets Manager blob (`kortix-<env>-env`) and on which date. The work stays open until a new user went through the feature on prod. A merge or a release with the flag off ships nothing. When the off path and the on path are both reachable, check that the old path cannot defeat the new one (for example, a free fallback that makes a paid trial pointless).

**Trigger surface:** Adding an `optBoolFalse` flag to `apps/api/src/config.ts` for a user-visible launch, or closing the issue of such a launch.

**Incident:** 2026-12-08 to 2026-12-10, the card-backed signup trial (#14042, #14047). The code reached prod in v0.18.3 with `KORTIX_SIGNUP_TRIAL_ENABLED` unset in all three blobs. The rollout stopped on an unanswered "dev only?" question in the team thread, and two days later the team asked why new signups saw no card request. With the flag on, closing Checkout also kept the Free plan's 500 monthly credits, so the trial added nothing. #14042 had never run against Stripe test mode. Fixed in #14106: no Free credits for a first workspace while the trial is on, a trial-end date bug found in the first real Checkout run, and the flag set on dev and prod.

**Enforcement:** none yet: a PR template line for new `optBoolFalse` flags ("flag flip: env, owner, date") checked by the create-pr skill.
