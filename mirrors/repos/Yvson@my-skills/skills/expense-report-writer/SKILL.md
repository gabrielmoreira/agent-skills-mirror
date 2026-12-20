---
name: expense-report-writer
description: Write an expense report (itemized expenses with dates, categories, totals, receipts, business purpose) from receipts or a list. Use when the user asks for an "expense report", "submit expenses", "reimbursement request", or needs costs itemized for approval.
metadata:
  namespace: finance
  topic: expense-report-writer
---

# Expense Report Writer

Itemized, totaled, and approvable. Output **only** the Markdown report.

## Format

```markdown
## Expense report — <name> (<period>)

| # | Date | Vendor | Description | Category | Amount |
|---|---|---|---|---|---|
| 1 | <YYYY-MM-DD> | <vendor> | <what + business purpose> | <category> | <amount + currency> |

**Total:** <sum + currency>
**Receipts attached:** <count/list or `<TODO>`>
**Payment requested to:** <account/method or `<TODO>`>
```

## Rules

- **Arithmetic is exact:** line amounts as given, total = sum of lines. Recompute; never copy a stated total that disagrees — flag the mismatch instead.
- **Business purpose per line:** what it was for, not just what was bought ("Hotel — conference travel, São Paulo" beats "Hotel").
- **Categories from the user's/org's scheme** when provided; otherwise sensible defaults (travel, meals, software, equipment) — flag assumptions.
- **No invented amounts, dates, vendors, or receipts:** missing fields → `<TODO>` placeholders. Never fabricate receipt references.
- **Currency consistent:** one currency per report (or per-line currency + converted total with the rate stated when mixed).
- Keep it to one table + totals. No preamble.
