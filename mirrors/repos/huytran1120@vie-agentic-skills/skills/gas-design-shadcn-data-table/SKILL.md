---
name: gas-design-shadcn-data-table
description: Use for /gas-design-shadcn-data-table. Use when building a sortable, filterable, paginated data table with shadcn/ui Table and TanStack Table, including column design, row actions, and empty states.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Data tables with shadcn/ui and TanStack Table

shadcn ships the table markup; TanStack Table is the headless logic for sorting, filtering, pagination, and selection.

## Workflow

1. Design columns first with the user's task in mind (`gas-design-ix-data-tables`): which column identifies the row, which are compared, which are actions.
2. Define `ColumnDef<T>[]` with headers, cells, and formatting. Right-align numbers and use tabular figures.
3. Create the table with `useReactTable` and only the row models you need (core, sorted, filtered, pagination).
4. Decide where state lives. For shareable views, put sort, filter, and page in the URL; for server data, do sorting and paging on the server.
5. Render with shadcn `Table` parts. Add a toolbar (filter input, column visibility), row actions in a `DropdownMenu`, and an empty state row.

```tsx
const columns: ColumnDef<Invoice>[] = [
  { accessorKey: 'number', header: 'Invoice' },
  { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge value={row.original.status} /> },
  { accessorKey: 'amount', header: () => <div className="text-right">Amount</div>,
    cell: ({ row }) => <div className="text-right tabular-nums">{fmt.format(row.original.amount)}</div> },
];
const table = useReactTable({ data, columns, getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel() });
```

## Rules

- Sortable headers are buttons with `aria-sort` on the header cell.
- Keep the header sticky on long tables; virtualize past a few hundred rows.
- Row click and row actions must not conflict; give actions their own button.

## Pitfalls

- Client-side sorting of one page of server data.
- Hiding the empty and loading states.
- Twelve columns on mobile with no responsive plan.

## Checklist

- [ ] Columns chosen from user tasks
- [ ] Numbers right-aligned with tabular figures
- [ ] Sort state announced via `aria-sort`
- [ ] Empty, loading, and error rows designed

## Sources

- shadcn/ui data table guide: https://ui.shadcn.com/docs/components/data-table
- TanStack Table: https://tanstack.com/table/latest
- MDN, font-variant-numeric: https://developer.mozilla.org/en-US/docs/Web/CSS/font-variant-numeric
