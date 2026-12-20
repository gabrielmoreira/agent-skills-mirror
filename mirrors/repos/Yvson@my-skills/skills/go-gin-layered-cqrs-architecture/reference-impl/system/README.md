# Validation scaffold — generated from the skill alone (Go/Gin)

This system was scaffolded **only** from `go-gin-layered-cqrs-architecture`
(SKILL.md + references/) to validate the skill is sufficient to build a complete
project. No other blueprint was consulted.

## What was generated

| Piece | Source in skill |
|---|---|
| `services/service-a/` (domain/application/persistence/api/tests) | §2–§9 + `reference-impl/src/` |
| `docker-compose.yml` (service + Postgres + RabbitMQ + S3Mock) | §13.9 |
| `infra/environments/dev.yaml` (Helm values) | §13.1 + `references/helm-chart/` |
| K8s manifests (Deployment/Service/HPA/PDB/NetworkPolicy) | `references/helm-chart/` (§13.2) |
| Gateway + HTTPRoute + cert-manager | `references/k8s/base/` (§13.3) |
| Terraform modules (network/postgres/broker/s3) | `references/terraform/modules/` (§13.7) |
| OTel collector + service telemetry | `references/otel/` (§13.6) |
| CI/CD workflow | `references/github-actions/ci-cd.yml` (§13.8) |
| Load test + runbooks/drills | `references/loadtest/`, `references/drills/` (§13.11) |

## Validation performed

- `go test ./...` — **6 unit + 3 integration subtests passed**: domain invariants, handler orchestration
  (mocked ports), and Testcontainers PostgreSQL integration (health,
  create→feed, validation Problem JSON).
- `helm lint` + `helm template` — chart renders cleanly.
- `docker compose config` — system compose validates.

## Run it

```bash
docker compose up --build
curl http://localhost:5001/health/ready
DOCKER_API_VERSION=1.44 go test ./services/service-a/tests/...
```
