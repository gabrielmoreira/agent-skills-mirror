---
recorded: 2026-12-06T20:39:26Z
incident_date: 2026-12-05
---
# Rotate the production database password with a second login role, never in place: one role has one password, and every running task loses the database until the roll ends

**Rule:** Never change the password of the role the running tasks use. Create a second login role with the same grants and a new random password. Write its `DATABASE_URL` into `kortix-<env>-env` and the migration secret (`PROD_DATABASE_URL`), roll the API, the worker and the gateway, and confirm that every task connects as the new role. Only then disable the old role's login. Through the Supabase pooler a role connects as `<role>.<project_ref>`; prove the second-role path on staging before prod. If a second role is not possible, write the secret first, change the password in the lowest-traffic window, roll at once, and announce the minutes of errors before you start.

**Trigger surface:** Rotating the database password or `DATABASE_URL` of a hosted environment (the CASA key-management review, staff departure, a suspected leak); any secret that exists in one copy on the server side, so old and new tasks cannot both hold a valid value.

**Incident:** 2026-12-05, a planned prod database password rotation during the CASA work. The password changed in place at 15:53:35Z, then the secret was written and the services were rolled. The old tasks kept the old password for about 3 minutes: `28P01 password authentication failed`, then the pooler answered `ECIRCUITBREAKER`. From 15:53:30Z to about 15:57Z the prod API returned 5xx, peak 1,338 of 1,533 requests in one minute (87%), and sandbox-proxy requests to about 17 boxes got 503. The audit queue dead-lettered 2,446 events (entry `2026-12-05T160016Z`). The master-key rotation of 2026-12-06 used two keys readable at once and two rolls, and no request failed.

**Enforcement:** None yet: `.agents/skills/compliance/references/key-management.md` names the second-role procedure. The enforcer to build is a staging run of that procedure with a probe that fails on any 5xx during the roll.
