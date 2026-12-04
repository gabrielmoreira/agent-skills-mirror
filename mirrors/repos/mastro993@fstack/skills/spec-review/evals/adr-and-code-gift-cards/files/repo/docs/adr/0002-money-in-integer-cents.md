# 2. Money is stored as integer cents

Status: accepted

## Context

Totals computed with decimal euros drifted by a cent on some orders after rounding.

## Decision

Every money amount, in the database and in code, is an integer number of cents (`INTEGER` columns ending in `_cents`). Conversion to euros happens only when formatting for display.

## Consequences

No rounding inside calculations; display code formats cents.
