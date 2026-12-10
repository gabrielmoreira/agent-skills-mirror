---
name: gas-design-data-viz
description: Use for /gas-design-data-viz. Use when designing charts and dashboards: choosing the chart from the question, honest scales, direct labels, accessible color palettes, and text alternatives.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Data visualization

## Workflow

1. **Write the question** the chart answers ("Is revenue growing faster than cost?").
2. **Pick the encoding** from the question:
   - Change over time: line chart.
   - Compare categories: bar chart (horizontal for long labels), sorted.
   - Part of whole: stacked bar; a pie only for 2 or 3 parts.
   - Distribution: histogram, box plot.
   - Relationship: scatter plot.
3. **Make it honest**: bar charts start at zero; label axes and units; do not use dual axes that imply false correlation.
4. **Maximize the data-ink ratio**: remove heavy gridlines, borders, and 3D effects.
5. **Label directly** on lines and bars instead of a legend when possible.
6. **Color**: sequential palettes for ordered data, diverging for above and below a midpoint, categorical for groups; check colorblind safety.
7. **Accessibility**: a title that states the takeaway, a data table or summary text, and non-color encodings.

## Pitfalls

- Pie charts with 9 slices.
- Rainbow palettes for ordered data.
- Truncated y-axes on bar charts.

## Checklist

- [ ] Question written and chart type follows from it
- [ ] Axes labeled, honest baselines
- [ ] Direct labels or a clear legend
- [ ] Palette checked for color vision deficiency
- [ ] Text alternative or table provided

## Sources

- Edward Tufte, The Visual Display of Quantitative Information: https://www.edwardtufte.com/
- ColorBrewer palettes: https://colorbrewer2.org/
- Vega-Lite: https://vega.github.io/vega-lite/
- D3: https://d3js.org/
