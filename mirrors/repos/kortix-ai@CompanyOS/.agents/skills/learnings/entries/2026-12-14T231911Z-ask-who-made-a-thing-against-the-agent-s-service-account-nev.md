---
recorded: 2026-12-14T23:19:11Z
incident_date: 2026-12-14
---
# Ask who made a thing against the agent's service account, never against the acting principal

**Rule:** A rule "the agent made it, so the agent may open it" compares the creator with a principal of type `service_account`. `actingPrincipal` answers the person for a session that acts as its person. Check the type before you compare the id.

**Trigger surface:** `actingPrincipal(...)` compared with a `created_by` column, `apps/api/src/apps/access.ts`, and every test file that replaces `iam/actor` with `mock.module`.

**Near-miss:** 2026-12-14, on `dev` only, found before a release carried it. #14543 let an agent open an App it made. My Kortix has no service account while a person drives it, so the rule compared the person with the creator. My Kortix passed the App gate with its own token on every private and restricted App that person made, with no App in its grant. The impact was small: My Kortix may already open those Apps through a link signed as its person (`access-session-subject.ts`). The gate still broke its own rule and differed from production. Four tests assert the opposite. They did not run: their `iam/actor` stub lacked the new `actingPrincipal` export, so the file failed to load and looked like a stale stub.

**Enforcement:** `apps/api/src/apps/agent-gate-dispatch.test.ts` refuses a session that acts as its person on an App that person made. Its stub now spreads the real module, so a new export cannot stop the file from loading. When a test file fails to load, fix the load first, then read every assertion as if it were new.
