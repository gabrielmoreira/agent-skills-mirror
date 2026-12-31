# Worked example: a pricing section and a demo form

Invented site, files and numbers.

## Card

"Build the new pricing section and the demo request form on the homepage." Write list: `src/sections/Pricing.tsx`,
`src/sections/DemoForm.tsx`, `src/pages/index.tsx`, `tests/home.test.ts`.

## 1. Set up

Fresh worktree off main. Shots of the current homepage at 1440 and 390 in light and dark: 4 files.

## 2. Build with the kit

Pricing uses the kit's `Section`, `Heading` and `Card`. Calls to action come from the shared `cta.ts`. The demo form
is one column on phones with `type="email"` and autocomplete hints. Four fields only: name, work email, company,
team size.

## 3. Both tones

Light override added for the pricing card border and its hover state. Contrast computed: plan price text 12.1:1 in
light and 11.4:1 in dark.

## 4. Performance (390 px, throttled mobile profile)

| Metric | Before | After |
|---|---|---|
| Largest Contentful Paint | 2.1 s | 2.3 s |
| Cumulative Layout Shift | 0.02 | 0.14 |

Layout shift over budget: the plan icons had no size. Added `width` and `height`. Re-run: 0.03.

## 5. Finish audit

```text
$ node S/finish_audit.mjs http://localhost:3000 / /pricing
contrast      http://localhost:3000/  390px  dark   span.badge "Most popular" 3.10:1, needs 4.5:1
overflow      http://localhost:3000/  390px  light  6px wider than the viewport, widest element div.plan-row
pages 2, runs 8, findings 2 (contrast 1, overflow 1)
```

Fixed the badge token pairing and let the plan row wrap. Re-run: findings 0.

## 6. Hand-back

Type check clean. Page tests 18 passed. Before and after shots (8), the audit output above and the performance table.
Robots and sitemap untouched (owned by SEO Implementation Engineer Agent).
