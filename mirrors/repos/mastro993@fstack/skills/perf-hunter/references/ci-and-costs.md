# Measuring CI and costs

## CI

- Compare runs of the same jobs under the same trigger. Take the baseline from the successful pull request runs of the last 30 days: median wall time, billed minutes, and number of runs. Take the after number from the new pull request's own runs, 5 at most.
- For a workflow that pull requests don't run, take the baseline from its own runs, call the after number an estimate, and leave the pull request a draft.
- Every check CI makes today, it still makes, and a failing test still fails the run. Test a cold cache and a fork's pull request too.
- Never start a release or deploy workflow.
- In the description, give the time before and after and the minutes saved over 30 days.

## Costs

- Measure what the provider bills for: queries, rows, bytes, calls, or compute time per request or job.
- In the description, give that number before and after and the saving over 30 days, with the price and volume behind it. Without a bill, call the saving an estimate.
- Keep every log that an alert, an audit, or billing reads.
- Only read from providers.

A win that needs a new paid service, or a change to a provider's plan or settings, goes in the ranking with its price, not in a pull request.
