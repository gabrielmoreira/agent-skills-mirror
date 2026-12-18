---
recorded: 2026-12-17T11:40:54Z
incident_date: 2026-12-17
supersedes: 2026-12-17T033213Z-keep-a-new-api-task-ready-before-the-load-balancer-s-second.md
---
# Give the API's ECS service a health check grace period that covers a slow start

**Rule:** Keep `health_check_grace_period_seconds` on the API's ECS service (`aws_ecs_service.this` in `infra/terraform/modules/ecs-api`) longer than the slowest start plus 2 passing checks: 120 s today. A new task answers 503 on `/health/ready` while it boots, warms (`replica/session-path-warm.ts`) and proves its serving path. With no grace period, ECS replaced it after 2 failed check rounds, about 20-30 s after registration. The load balancer sends a task no request until 2 checks pass, so the grace period never routes traffic to a task that is not ready. This replaces the earlier entry's "deploy outside 03:00-04:30Z" workaround.

**Trigger surface:** Changing the ECS service or the target group health check in `infra/terraform/modules/ecs-api/main.tf`, or adding work before readiness in `apps/api/src/bootstrap.ts`.

**Incident:** 2026-12-17, v0.18.17. Staging's API roll rolled back at 03:24Z (new tasks ready +28.6 s after first log). In prod the same day all 18 new API tasks answered 503 first and were ready 17-40 s after their first log line, with about 11 s more between registration and the first log line. ECS replaced 4 of them, 4-8 s before they were ready: 1 in the release roll, 3 in the 09:38-10:26Z autoscaling scale-outs, so the added capacity arrived about 1 min late. No request failed.

**Enforcement:** `infra/terraform/modules/ecs-api/tests/health_grace.tftest.hcl` (Terraform CI) fails when the grace period drops under 90 s, or when the target group's 15 s interval or 2-pass healthy threshold changes without re-sizing it.
