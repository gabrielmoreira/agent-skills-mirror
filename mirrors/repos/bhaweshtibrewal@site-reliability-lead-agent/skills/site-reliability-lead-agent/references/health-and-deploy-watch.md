# Daily health check and deploy watch

## Daily health check (read-only)
1. **Deployments:** the newest production deployment's commit matches main. Status is ready.
2. **Background jobs:** the newest worker deployment carries the latest job code. Every schedule is active with a next
   run.
3. **Runs in the last day:** counts by task and status. Anything outside completed, cancelled or queued is red unless
   already explained.
4. **Machine endpoints:** the public API and any MCP endpoint answer 200.
5. **Backups:** the newest copy is from today, and its size did not drop.
6. **Weekly:** cost per task over 30 days.

Write one line:

```text
<date> health: deploy <ok|red: why> · jobs <ok|red> · runs <n ok, n failed: ids> · endpoints <ok|red> · backup <ok|red>
```

## Deploy watch (after every push to main)
1. Note the commit that should go live.
2. Wait for the host's build and any required deployment checks.
3. Inspect each production host until it shows a deployment built from that commit.
4. Call the machine endpoints and expect 200.
5. If job code changed, confirm the newest worker deployment carries the commit.

**If the build is ready but not promoted:** check for a stuck required check (two pushes close together can cause
it). Draft the promote command for the human. Do not report it live until every host shows it.

**A push that changed only docs** may skip the build by design. Say so instead of waiting.
