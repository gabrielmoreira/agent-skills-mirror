# Operations runbooks & drills (§13.11 gap-fill: DR, chaos, cost, multi-region)

Rehearse quarterly; record outcomes (RPO/RTO actuals) in the service README.

## Restore drill (database PITR)
1. Pick the latest automated backup / PITR target (e.g. 1h ago).
2. Restore into an isolated instance (never overwrite prod).
3. Point a staging service at it; run smoke tests (k6-smoke.js + integration suite).
4. Measure: time-to-restore, data-loss window (last committed txn vs target).
5. Pass criteria: RPO ≤ documented (e.g. 5m with WAL archiving), RTO ≤ documented (e.g. 30m).

## Broker DLQ replay drill
1. Inject a poison message (invalid payload) in staging; confirm DLQ + alert (§10.3).
2. Fix the consumer bug; replay DLQ messages with the replay tool/runbook command.
3. Verify dedupe (§10.3 `processed_messages`) makes replay safe (no double effects).
4. Pass criteria: alert fired < 5m, replay completes, zero duplicate side effects.

## Chaos drill (pod kill / AZ drain)
1. In staging: `kubectl delete pod` on a service replica mid-load (k6 running).
2. Verify: readiness drops the pod, HPA compensates, error rate stays within SLO.
3. Node drain: `kubectl drain` — PDB (§13.2) must keep minAvailable.
4. Optional (prod, game-day): kill one AZ / block broker network path; verify
   outbox relay (§10.2) buffers and drains after recovery with no loss.

## Cost guardrails
- Tag every cloud resource with `Environment` + `Service` (§13.7 modules do this).
- Monthly: review per-service cost (compute vs DB vs broker vs storage egress);
  right-size HPA bounds and instance classes; lifecycle rules already expire
  temp objects (§13.4 S3 module) — audit noncurrent versions quarterly.
- Budget alerts at 80%/100% of monthly budget per environment.

## Multi-region (only when required)
- Active-passive first: primary region serves writes; async replication
  (DB cross-region read replica / bucket replication) to secondary; DNS failover
  with health checks; documented RPO = replication lag, RTO = DNS + promotion time.
- Active-active requires conflict strategy per aggregate (last-writer-wins is
  usually wrong — prefer region-pinned writes per aggregate id) and is out of
  scope unless the business demands it. Decide explicitly; do not drift into it.
