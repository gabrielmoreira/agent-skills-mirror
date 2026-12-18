---
recorded: 2026-12-17T03:32:13Z
incident_date: 2026-12-17
---
# Keep a new API task ready before the load balancer's second health check, and keep deploys out of the 03:00-04:30Z trigger window until it is

**Rule:** A new API task must answer `200` on `/health/ready` before the load balancer's second check round, about 20 s after start. The API services run with ECS `healthCheckGracePeriodSeconds = 0`, and the target group checks every 15 s. Two rounds of `503` make ECS replace the task, and the deployment circuit breaker rolls the deploy back. Anything added to readiness (`replica/session-path-warm.ts`, `replica/serving-path-check.ts`) must fit inside that time on a loaded database. Until the limit is fixed, retry a failed staging roll after the daily scheduled-trigger window (03:00–03:28Z, plus 60 min) instead of right away.

**Trigger surface:** Adding work before readiness in `apps/api/src/bootstrap.ts`, changing the ALB target group or the ECS service in `infra/terraform/modules/ecs-api/main.tf`, or reading a Deploy Staging / Deploy Prod failure that says "ECS deployment circuit breaker: tasks failed to start" with "Task failed ELB health checks".

**Incident:** 2026-12-17, release v0.18.17. Deploy Staging rolled the API at 03:13–03:24Z. Every day at 03:00–03:28Z, scheduled triggers in staging's seeded test workspaces start 32 sessions in 31 workspaces. So each new task warmed 19–20 workspaces, hit the 15 s warm budget, and its first logged-in read timed out at 5 s. It reported ready at +28.6 s. The ALB had seen two rounds of `503` and marked it unhealthy, so ECS rolled back to the previous task definition. The same code had rolled out at 02:46Z with 0 recent workspaces, ready at +7.7 s. Prod tasks on 2026-12-16 warmed 6–9 workspaces and were ready at +20–21 s, 2–4 s before the second round. The release waited about 1 h for the window to clear. No prod impact.

**Enforcement:** none yet. Two candidates: set `health_check_grace_period_seconds` on `aws_ecs_service.this` (ECS then ignores ALB health while readiness runs, and the ALB still routes no traffic to the task until it is ready), or cap the total readiness wait in `bootstrap.ts` well under 20 s. `ecs-deploy.sh` prints the rollout diagnostics; the task log's `[session-path-warm] done before ready` and `[serving-path] ... reports ready` lines give the timing.
