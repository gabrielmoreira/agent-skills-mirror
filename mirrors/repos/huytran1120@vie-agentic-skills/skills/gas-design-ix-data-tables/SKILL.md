---
name: gas-design-ix-data-tables
description: Use for /gas-design-ix-data-tables. Use when designing data tables for comparison and action: column choice and order, alignment, density, sorting and filtering, sticky headers, row actions, and small-screen strategies.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Data table design

## Workflow

1. **List user tasks**: find a record, compare values, act on rows, export.
2. **Columns**: identifying column first and sticky; keep to what supports the tasks; let users hide or add columns.
3. **Alignment**: text left, numbers right with tabular figures, headers aligned like their data.
4. **Density**: offer comfortable and compact if users differ; row height about 40 to 56 px.
5. **Sort and filter**: sortable headers with direction icons and `aria-sort`; filters visible as chips.
6. **Row actions**: hover-revealed actions also need a visible menu button for touch and keyboard.
7. **Bulk actions**: checkbox column, a bar showing "3 selected" with actions.
8. **Small screens**: prioritize columns, allow horizontal scroll with a sticky first column, or switch to cards for simple records.

## Accessibility

- Use real `<table>` markup with `<th scope="col">`. Use the ARIA grid pattern only if cells are interactive with arrow-key navigation.

## Checklist

- [ ] Columns justified by tasks
- [ ] Numbers right-aligned and tabular
- [ ] Sort announced, filters visible
- [ ] Row actions reachable without hover
- [ ] Small-screen plan

## Sources

- Nielsen Norman Group, Data Tables: Four Major User Tasks: https://www.nngroup.com/articles/data-tables/
- WAI-ARIA APG, Grid Pattern: https://www.w3.org/WAI/ARIA/apg/patterns/grid/
