---
recorded: 2026-12-10T18:11:34Z
incident_date: 2026-12-10
---
# Read the repository back after a 500 from GitHub's create; never fail a create on it

**Rule:** A `500` from `POST /orgs/{org}/repos` is not a refusal. GitHub can
answer `500` with an empty body after it committed the repository. Treat `500`
like `502`/`503`/`504` in `createRepo`
(`apps/api/src/projects/github-repositories.ts`): read the repository back,
adopt it when it exists, and retry the POST only when the read answers `404`.
A fresh `422` "already exists" with no earlier error stays a hard failure.

**Trigger surface:** Changing the retry, timeout or error mapping of any
GitHub write in `apps/api/src/projects/github-*.ts`, or adding a new GitHub
write (create, rename, transfer, delete) that a person waits on.

**Incident:** 2026-12-10, production v0.18.4, from about 16:47 UTC. GitHub
answered every repository create in the managed org with `500` and an empty
body, and still made each repository. `DELETE /repos/...` also answered `500`
and left the repository. GitHub's status page showed no incident. `createRepo`
retried only `502`/`503`/`504`, so every new managed workspace failed at
`create_repo`: the provision deleted the workspace row, and a paying signup
trial user saw a blank loader, then "This workspace is gone", then a "Set up"
retry that failed with `422` "Repository creation failed" because the first
attempt's repository existed. Dev had the same failure. Fixed by #14127 (dev)
and the v0.18.5 hotfix. Blast radius: every workspace create from the managed
org during the window; no data loss. Empty repositories from the failed
creates stay in the managed org until GitHub deletes work again.

**Enforcement:** `apps/api/src/projects/github-create-retry.test.ts` ("a 500
that still created the repository is read back, not failed", "a 500 with
nothing created retries the POST after an absent read", and the kept "initial
structured 422 collision does not recover or retry").
