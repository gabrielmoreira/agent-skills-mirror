---
name: gas-design-ds-visual-regression
description: Use for /gas-design-ds-visual-regression. Use when catching unintended visual changes in components and pages with screenshot tests (Playwright toHaveScreenshot, Chromatic, or similar), with stable rendering and review workflow.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Visual regression testing

## Workflow

1. **Choose the level**: component stories (broad, fast) and a few key pages (integration).
2. **Make rendering deterministic**: fixed viewport, fonts loaded, animations disabled, fixed dates and data, no random content.
3. **Capture baselines** on the CI platform (fonts render differently across OSes).
4. **Review diffs** in pull requests; accept intended changes, fix unintended ones.

```ts
import { test, expect } from '@playwright/test';

test('pricing page', async ({ page }) => {
  await page.goto('/pricing');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page).toHaveScreenshot('pricing.png', { fullPage: true, maxDiffPixelRatio: 0.01 });
});
```

5. **Cover themes and breakpoints** for key components: light and dark, narrow and wide.

## Pitfalls

- Baselines generated on a laptop and compared in Linux CI.
- Flaky diffs from animations or late-loading images.

## Checklist

- [ ] Deterministic rendering
- [ ] Baselines from CI environment
- [ ] Themes and breakpoints covered
- [ ] Diff review part of PR process

## Sources

- Playwright, Visual comparisons: https://playwright.dev/docs/test-snapshots
- Chromatic docs: https://www.chromatic.com/docs/
