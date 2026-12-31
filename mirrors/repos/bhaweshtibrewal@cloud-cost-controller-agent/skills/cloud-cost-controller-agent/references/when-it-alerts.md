# When a meter alerts

## WARN (default 70 percent)

- Say it in one line in the hand-back. No action is forced.
- Look for waste: runs on every push to branches nobody reviews, duplicate workflows, deploys of docs-only changes.

## ALERT (default 90 percent)

1. Hold anything that spends the allowance: pushes that deploy, pushes that start CI, scheduled jobs you can pause.
2. Batch what is waiting into one push for after the reset or after the limit is raised.
3. Run the expensive checks locally instead, where that is possible.
4. Ask the owner whether to wait for the reset or raise the limit. Raising a limit costs money, so it is their call.

## NOT READ

The guard could not read the number (signed out, no network, rate limited or a renamed repo). Never treat it as zero.
Fix the read or check the dashboard by hand before a push that depends on it.

## Stale or red nightly run

A red nightly run means main is broken now, not later. Read the failing job first. A stale run means the schedule
stopped, often because the CI allowance ran out, so check the minutes meter next.
