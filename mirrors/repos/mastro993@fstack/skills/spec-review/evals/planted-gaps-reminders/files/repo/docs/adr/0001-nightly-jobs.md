# 1. Background work runs as nightly jobs

Status: accepted

## Context

Ledgerly runs on one small server. A queue would be another service to operate.

## Decision

Background work runs as nightly jobs: a function in `src/jobs/` registered in `src/jobs/index.js`, which cron starts at 02:00 server time. A job must be safe to run twice on the same night.

## Consequences

Work happens at most once a day.
