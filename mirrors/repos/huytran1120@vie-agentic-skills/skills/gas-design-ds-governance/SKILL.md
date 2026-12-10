---
name: gas-design-ds-governance
description: Use for /gas-design-ds-governance. Use when running a design system as a product: contribution model, semver releases, changesets, deprecation policy, codemods, adoption metrics, and decision records.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Design system governance

## Operating model

- **Owners**: a core team, plus contributors from product teams.
- **Contribution path**: proposal (problem, use cases, prior art), design review, API review (`gas-design-ds-component-api`), implementation with stories and tests, docs.
- **Decision records** for significant choices.

## Releases

- **Semver**: breaking changes (prop renames, removed variants, visual changes that break layouts) are major.
- **Changesets** to record changes per PR and generate changelogs.
- **Deprecation**: mark deprecated with a console warning and docs note, provide a codemod, remove in the next major.

```bash
npx changeset          # describe the change and bump type
npx changeset version  # bump versions and write changelogs
```

## Adoption

- Measure usage of system components versus local copies (code search).
- Track open issues and time to resolve.
- Survey consumers yearly.

## Checklist

- [ ] Contribution process documented
- [ ] Semver and changesets in use
- [ ] Deprecations have codemods and timelines
- [ ] Adoption measured

## Sources

- Semantic Versioning: https://semver.org/
- Changesets: https://github.com/changesets/changesets
- Shopify Polaris: https://polaris.shopify.com/
