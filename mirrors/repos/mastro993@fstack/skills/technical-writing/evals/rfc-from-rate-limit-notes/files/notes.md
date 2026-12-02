rate limits rfc - notes from the api sync

problem: one tenant's batch import took the shared api down for everyone last month (p99 went from
180ms to 9s, we blew the 99.9% SLO for the week)

- each tenant should get 100 QPS sustained, burst up to 200 for 1s
- customers who go over get a 429 with a Retry-After header in seconds, this is required
- limits are counted per account across all api keys of that account
- enterprise accounts can ask support for a higher limit, up to 1000 QPS
- health checks (/healthz) are not counted
- we'll add per-endpoint limits soon, not in this rfc
- open question: do internal service accounts get exempted?
- owner: platform team. reviewers: billing + support leads
