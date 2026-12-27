# Targets other than the app

Each target replaces three parts of the kickoff: its first paragraph, the list of places to hunt, and the sentence on bad conditions. Its last paragraph is added after them. The rest stays.

## CI

- First paragraph: `My friend looked at our CI and said it could finish 4x faster. Find out how.`
- Places: `jobs that could run in parallel, work repeated between jobs, missing caches, slow setup, slow or flaky tests, jobs that run when nothing they check has changed, runner size`
- Bad conditions: `Test the bad conditions too: a cold cache, a fork's pull request, a failing test, which must still fail the run.`
- Added:

```text
Compare runs of the same jobs under the same trigger. Take the baseline from the successful pull request runs of the last 30 days: median wall time, billed minutes, and number of runs. Take the after number from the new pull request's own runs, 5 at most. For a workflow that pull requests don't run, take the baseline from its own runs, call the after number an estimate, and leave the pull request a draft. Every check CI makes today, it still makes. Never start a release or deploy workflow. Under the 10WH line, give the time before and after and the minutes saved over 30 days. A win that needs a new paid service goes in the ranking with its price, not in a pull request.
```

## Costs

Before starting the hunter, ask the user for read access to the providers' bills or usage pages, or an export. With none, go on, and call every saving an estimate.

- First paragraph: `My friend looked at this codebase and said we pay 10x more than we need to run it. Find where.`
- Places: `repeated database trips, queries that fetch more than they use, missing caches, huge payloads, noisy logs, jobs that run when nobody needs them, calls to paid APIs`
- Bad conditions: `Test the bad conditions too: huge accounts, an empty or stale cache, a provider that is down.`
- Added:

```text
Measure what the provider bills for: queries, rows, bytes, calls, or compute time per request or job. Under the 10WH line, give that number before and after and the saving over 30 days, with the price and volume behind it. Keep every log that an alert, an audit, or billing reads. Only read from providers: a change to a plan or a setting goes in the ranking, not in a pull request.
```
