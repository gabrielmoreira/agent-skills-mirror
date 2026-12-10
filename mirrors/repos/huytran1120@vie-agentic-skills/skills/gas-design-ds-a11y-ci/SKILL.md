---
name: gas-design-ds-a11y-ci
description: Use for /gas-design-ds-a11y-ci. Use when adding automated accessibility checks to a design system and app CI (axe in Storybook, Playwright, and unit tests), with the limits of automation and a manual test cadence.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Accessibility in CI

## Layers

1. **Lint**: `eslint-plugin-jsx-a11y` for obvious mistakes in JSX.
2. **Component**: axe on every Storybook story (`gas-design-ds-storybook`), or `jest-axe` / `vitest-axe` in unit tests.
3. **Page**: axe in Playwright for key flows.

```ts
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('checkout has no detectable a11y violations', async ({ page }) => {
  await page.goto('/checkout');
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(results.violations).toEqual([]);
});
```

## Limits

Automated tools detect only part of WCAG issues. They cannot judge alt text quality, focus order sense, or screen reader experience. Schedule manual keyboard and screen reader passes (`gas-design-hcd-screen-readers`) per release.

## Checklist

- [ ] Lint, component, and page checks in CI
- [ ] CI fails on new violations
- [ ] Manual passes scheduled per release

## Sources

- axe-core: https://github.com/dequelabs/axe-core
- Playwright, Accessibility testing: https://playwright.dev/docs/accessibility-testing
- Storybook, Accessibility tests: https://storybook.js.org/docs/writing-tests/accessibility-testing
