# Deploy watch (after every push to main)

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
3. Hand it to the lead. Do not push a fix to production yourself.

## If nothing built
A push that changed only docs or notes may skip the build by design. Check the host's ignore rule and say so.

## Deploy timing

- A file that was just published can answer 500 or time out for a short while (default 2 minutes, set as
  `settle_minutes`). Re-check after that wait before you call a rollback.
- A deploy that fails with a fetch error after a long image build, before the upload step, changed nothing. Retry
  it before you investigate further.
