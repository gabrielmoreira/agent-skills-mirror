# Production readiness (wider list)

Each line is real practice. Apply what fits your app and mark the rest n/a with a reason.

## Performance
- Pagination on every list. No N+1 queries. Indexes for the filters you use.
- Compression on responses. Modern image formats. Lazy load what is below the fold.
- Cache only measured hot reads (see BH-01 and BH-02).

## Reliability
- Timeouts on every outbound call. Retries with backoff and a cap.
- Queues for slow work. Circuit breakers on flaky dependencies.
- Stateless servers so any instance can take any request.
- Idempotency on creates and payments.

## Security
- Parameterised queries everywhere. Role checks plus ownership checks.
- Secure, httpOnly, SameSite cookies. Keys on the server.
- Password hashing with Argon2id if you hash passwords yourself. Skip it when a managed auth provider does.

## Operations
- Backups that you have restored at least once. A rollback path for deploys.
- Structured logs with request ids. Tracing across services. A p95 latency number you watch.
- Integration tests on the main flows. Alerts on error rate and spend.

## Webhooks, shutdown and pools

- Webhook handlers verify the signature, store the event id and ignore a repeat. Failed events retry with backoff and
  land in a dead-letter table after N tries, with an alert.
- Graceful shutdown: on a stop signal, stop taking new requests, finish in-flight ones within a time limit, then
  close database and queue connections.
- A health endpoint (the process is up) and a readiness endpoint (its dependencies answer). Load balancers use
  readiness.
- Database connection pool limits sized to the database's connection cap divided by the number of instances, with
  headroom for migrations and admin sessions.

## Three traps that look safe

- **Hidden is not secret.** A value hidden with CSS, left in an HTML comment or sent in a JSON payload and not
  displayed still ships to every visitor. The server returns only the numbers it means to show. Check the page
  source and the network tab, not the screen.
- **A data cache can outlive a deploy.** Some hosts keep fetched-data caches across redeploys. After a price or
  limit change, purge or version the cache key, then read the value back from a live page.
- **A sensitive variable can read back empty.** Some platforms store secret environment variables write-only, so a
  dashboard or CLI read shows blank even when the value is set. Prove it from inside the running app with a
  length-only log line or a health check, never by printing the value.

## What not to do
- Do not add a shared cache by default. Measure first.
- Do not call an app production-ready because a checklist was pasted into an AI prompt. Tests and review decide.
