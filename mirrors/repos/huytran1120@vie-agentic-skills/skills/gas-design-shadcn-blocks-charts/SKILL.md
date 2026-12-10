---
name: gas-design-shadcn-blocks-charts
description: Use for /gas-design-shadcn-blocks-charts. Use when assembling pages from shadcn blocks (dashboards, sidebars, auth screens) and shadcn charts on Recharts, then adapting them so the result does not look like every other template.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Blocks and charts without the template look

## Workflow

1. Start from a block that matches the page job (sidebar app shell, login, dashboard). Add it with the CLI command shown on the blocks page.
2. Replace the content model first: real nav items, real metrics, real copy.
3. Apply the brand through theme variables, type scale, and spacing (`gas-design-shadcn-theming`, `gas-design-type-scale`).
4. Change at least one structural decision the template made (density, hierarchy, chart choice) based on the user's task.
5. For charts, pick the chart from the question (`gas-design-data-viz`), then configure the shadcn chart container with a `ChartConfig` that maps series to theme chart colors.

```tsx
const chartConfig = {
  revenue: { label: 'Revenue', color: 'var(--chart-1)' },
  cost: { label: 'Cost', color: 'var(--chart-2)' },
} satisfies ChartConfig;
```

## Rules

- Every chart has a title that states the takeaway, labeled axes, and a text alternative or table.
- Do not rely on color alone to distinguish series; add labels or patterns.
- Dashboards lead with the one number the user checks first.

## Pitfalls

- Shipping the demo layout with renamed labels.
- Six KPI cards with equal weight.
- Chart colors hard-coded instead of the chart tokens.

## Checklist

- [ ] Block content replaced with the real model
- [ ] At least one structural choice adapted to the task
- [ ] Charts use chart tokens and have text alternatives

## Sources

- shadcn/ui blocks: https://ui.shadcn.com/blocks
- shadcn/ui charts: https://ui.shadcn.com/charts
- Recharts: https://recharts.org/
