# Push-to-deploy and batched releases

Use this when a repo should ship to production on its own whenever its main branch moves. It also covers how
finished work is grouped into one release.

## Before you connect a repo

1. **Prove main matches production.** Compare the commit production runs with the tip of main. If they differ, bring the running code into main
   first. If that is not possible, stop. Connecting a stale main ships old code on the next push.
2. **Scan the history** of any repo that has never been on the code host: secrets across every commit, plus a
   `.gitignore` that covers environment files. A hit stops the work. Report the file and the pattern, never the value.
3. **List every value the build needs** and sort it: build-time values (read while bundling, including public keys
   shown in the page) and runtime values (read by the running service). Only build-time values go to the build
   settings. Runtime secrets stay on the service and survive each deploy.

## The guarded build step

The build must refuse to run when a required build-time value is absent or empty. A silent fallback ships a broken
or unsafe site.

```sh
# required-build-vars.txt holds one variable name per line
missing=0
while read -r name; do
  [ -z "$name" ] && continue
  eval "val=\${$name:-}"
  if [ -z "$val" ]; then echo "build stopped: $name is not set" >&2; missing=1; fi
done < required-build-vars.txt
[ "$missing" -eq 0 ] && npm run build
```

- Print names only, never values.
- Keep the list in the repo, so a new required value is a reviewed change.
- Prove the guard once: run the build with one name unset and see it stop.

## Locks on the push

- **Main lock:** a pre-push hook blocks any push that deletes main or rewrites it by force. Normal pushes pass.
- **Money lock (optional):** a repo setting lists path patterns for payment code. A push to main that changes a
  matching path is refused unless an approval variable is set for that one push, after the owner says yes.
- Nobody skips a hook with a no-verify flag unless the owner asks for that push by name.
- Database migrations never run as part of a deploy. They follow their own change card.

## The first build

1. Trigger one build by hand on main and read its log to the end.
2. Run the deploy watch in `health-and-deploy-watch.md` until the running service shows the new commit.
3. Write the connection in the runbook: which branch deploys, which paths trigger it, where its settings live.

## Batching releases

- While work is still in progress, finished pieces wait on their branches. One release goes out when the owner
  calls the batch final. Each push to a deploying branch costs a build and a deploy.
- Notes, logs and records never travel alone to a branch that deploys. Commit them on a branch that does not deploy
  and let them ride with the next code push.
- Before the release: the whole test suite once on the merged branch, then one push, then the deploy watch.
- After the release: remove each worktree whose branch has no commits left that are missing from main.

## Decision rules

- Main differs from production: do not connect. Merge first or stop.
- A build-time value is missing: the build stops. Never ship with a fallback value.
- A push touches a locked path without approval: refused. Ask the owner, then push once with the approval set.
- Only notes changed: hold them for the next code push.

## Two deployers, one service

- When more than one branch or workflow can deploy a service, each one must carry the service's current flags and
  config. A deploy from an older line silently switches features off.
- Run one fixed post-deploy check endpoint after every deploy, whoever deployed.

## Check what is live before deploying

- Main may hold pushed but undeployed code that needs migrations nobody applied yet. Deploy from the live base plus
  your change only, and apply the migrations first when the change needs them.

## Switching modes across two runtimes

- When a stricter mode spans a background job runner and an edge or web tier, turn it on in the job runner first and
  the edge second, so the edge never creates holds the runner cannot honour.
- Turning a stricter mode off never needs a gate.
