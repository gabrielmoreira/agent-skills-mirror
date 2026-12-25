---
recorded: 2026-12-24T18:00:14Z
incident_date: 2026-12-24
---
# Keep preview stack credentials preview-scoped, never shared environment secrets

**Rule:** A preview stack runs images built from the pull request, so every credential in its environment is readable by pull request code. The preview deploy reads its Stripe test credentials from the preview secret blob (`kortix-preview-env`), never from `kortix-staging-env`. `validatePreviewRuntimeSecrets` refuses a Stripe secret key that is not `sk_test_`/`rk_test_` or a webhook secret that is not `whsec_`.

**Trigger surface:** Editing `deploy-preview.yml` credential keys, `tests/src/core/preview-stack.ts`, or any preview demo tooling that reads Stripe credentials.

**Incident:** 2026-12-24, reported as KRTX-6029. The preview deploy mapped the staging Stripe secret key and webhook secret into the preview runtime. Fixed by reading the preview blob's test keys and validating their prefix.

**Enforcement:** `tests/unit/preview-stack.test.ts` asserts the preview deploy workflow has no `kortix-staging-env` reference, sources both Stripe keys from `kortix-preview-env`, and rejects non-test-mode keys; `infra/scripts/test-ecs-preview-runtime.py` pins the same workflow boundary.
