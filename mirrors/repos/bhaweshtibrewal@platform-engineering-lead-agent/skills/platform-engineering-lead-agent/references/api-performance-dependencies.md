# API changes, performance and dependency upgrades

## API changes

Applies to any API a client you do not deploy can call: public, partner, mobile app or agent endpoints.

- **Additive by default.** Add new fields and new endpoints. Never remove, rename or change the type of a field in place.
- **New required inputs are breaking.** Make a new input optional with a safe default, or version the endpoint.
- **Versioning.** Breaking changes go in a new version (a path such as `/v2/` or a version header). Pick one scheme and
  keep it.
- **Deprecation notice.** Announce in the changelog and to known clients, with a date. Pick a notice period and keep
  it (for example 90 days for public APIs). Send a deprecation header on the old version during that time.
- **Measure before removal.** Log calls to the old version. Remove it only when calls are near zero or the date has
  passed and clients were told twice.
- **Errors are part of the contract.** Status codes and error shapes change only with a version.
- **Document it in the diff.** The API change ships with its doc change in the same diff.

## Performance method

1. **Name the metric.** p95 latency of a route, queries per request, job duration or memory per worker. One per change.
2. **Measure before.** Same environment, same data size, enough requests to be stable (for example 200). Save the
   command and the raw output.
3. **Set the budget.** For example "p95 under 300 ms" or "no more than 4 queries per request". Write it in the brief.
4. **Change one thing.** An index, a batch, a cache or fewer round trips.
5. **Measure after** with the same command. Paste both numbers in the review note.
6. **Guard it.** Where cheap, add a test that fails if the query count grows (a query counter in the test).

| Metric | Before | After | Budget | Method |
|---|---|---|---|---|
| p95 latency, GET /reports | 820 ms | 240 ms | 300 ms | 200 requests, staging, same data |

## Dependency upgrade lane

- **Monthly batch.** One scoped batch a month: patch and minor versions together, each major version on its own task.
- **Scope.** List the packages, the versions and the changelog lines that matter. No unrelated changes in the batch.
- **Tests of every dependent.** Run the tests of every package or service that imports the upgraded one, not only the
  one you touched.
- **Security alerts.** The security engineer checks reachability. A reachable alert is fixed that week. An unreachable
  one waits for the monthly batch with a note.
- **Lock files.** The lock file change is reviewed like code. Unexpected new packages are a finding.
- **Rollback.** Each batch is one revertable commit.
