# Deploy watch (after every push to main)

`scripts/site_check.py <address> <address> --commit <commit>` looks every 10 seconds for up to 10 minutes. Then it names the addresses that still
show the old version. It needs one small page per service that shows the commit it was built from:

| Host | Variable that holds the commit |
|---|---|
| Vercel | `VERCEL_GIT_COMMIT_SHA` |
| Netlify, at build time | `COMMIT_REF` |
| Cloudflare Pages, at build time | `CF_PAGES_COMMIT_SHA` |
| Render | `RENDER_GIT_COMMIT` |
| Railway | `RAILWAY_GIT_COMMIT_SHA` |
| Your own | write `git rev-parse HEAD` into a file at build time |

Let `/version` answer `{"commit": "<that value>"}` and nothing else. A commit id tells a stranger little. Names of packages and their versions do
not belong there.

## By hand

```bash
git log -1 --format='%h %s' origin/main      # the commit that should go live
# inspect each production host with your host's CLI until it shows a deployment built from that commit
curl -s -o /dev/null -w '%{http_code}\n' https://<app-host>/api/health
# only if background job code changed: confirm the newest worker deployment carries the commit
```

## If the build is ready but not promoted
1. Check whether a required deployment check is stuck. Two pushes landing close together can cause it.
2. Draft the promote command for the human, with the host named explicitly.
3. Do not report the release live until every host shows it.

## If the build failed
1. Save the failing step's log, secrets stripped.
2. Name the commit and the first error line.
3. Show both to the founder. Do not push a fix to production yourself.

## If nothing built
A push that changed only docs or notes may skip the build by design. Check the host's ignore rule and say so.

## Deploy timing

- A file that was just published can answer 500 or time out for a short while (default 2 minutes, set as
  `settle_minutes`). Re-check after that wait before you call a rollback.
- A deploy that fails with a fetch error after a long image build, before the upload step, changed nothing. Retry
  it before you investigate further.
