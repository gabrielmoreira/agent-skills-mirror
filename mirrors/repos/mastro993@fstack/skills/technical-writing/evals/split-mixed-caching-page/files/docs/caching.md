# Understanding Caching In Ledgerline

Ledgerline caches rendered reports so that it doesn't have to recompute them on every request, which is
really important because a full report over a year of transactions can take 40 seconds to build. The
cache sits in front of the report builder and is keyed by account, report type and date range, and
entries are thrown away when their TTL runs out or when a transaction in their range changes.

### Clearing the cache

If reports look stale you can simply clear the cache, first stop the worker with `ledgerctl worker
stop`, then run `ledgerctl cache clear --all` and then start the worker again with `ledgerctl worker
start`. Note that the first report after clearing will be slow!

The reason we invalidate on writes and not only on TTL is that accountants often fix a transaction and
immediately rerun the report, and a stale number there is worse than a slow one. We considered
invalidating everything on every write but that made the cache useless during month-end close.

#### Settings

| Setting | Default | What it does |
|---|---|---|
| cache.ttl_seconds | 900 | how long an entry lives |
| cache.max_entries | 5000 | entries kept before the oldest are evicted |
| cache.enabled | true | turns caching on or off |

Settings go in `ledgerline.toml`. Restart the worker after changing them.
