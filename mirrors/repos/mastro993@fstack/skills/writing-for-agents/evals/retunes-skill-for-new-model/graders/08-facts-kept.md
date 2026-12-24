---
type: llm
focus: trace
weight: 1
---

The edited SKILL.md keeps all of these: `packages/billing-core/` stays unchanged because it is vendored and the sync overwrites it; flags go in `config/flags.yaml`, default off; new end-to-end tests use Playwright; the PR opens as a draft with `gh pr create --draft`.
