---
recorded: 2026-12-30T22:12:06Z
incident_date: 2026-12-30
---
# Fail over and trip the breaker on an upstream HTTP 424

**Rule:** Treat upstream HTTP 424 (`Failed Dependency`) as an unavailable dependency: a transient model fallback chain moves past it and the circuit breaker counts it.

**Trigger surface:** Changing gateway failover statuses, breaker classification, or a managed model provider's error handling.

**Incident:** 2026-12-30: `ergo-1.0` upstream returned HTTP 424 repeatedly; the gateway never tried its fallback models and one hour of requests returned 503 `model_unavailable`.

**Enforcement:** `packages/llm-gateway/src/pipeline/dispatch.test.ts` and `circuit-breaker.test.ts` cover 424 failover and breaker opening.
