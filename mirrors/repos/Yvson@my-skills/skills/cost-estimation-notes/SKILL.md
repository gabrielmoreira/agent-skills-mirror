---
name: cost-estimation-notes
description: Estimate cloud/infrastructure/tooling costs with assumptions, ranges, and cost drivers. Use when the user asks to "estimate cost", "how much will X cost", "cloud cost for...", or needs a budget range before committing to an architecture/vendor.
metadata:
  namespace: finance
  topic: cost-estimation-notes
---

# Cost Estimation Notes

Ranges with assumptions — never false-precision point estimates. Output **only** the Markdown notes.

## Format

```markdown
## Cost estimate: <system/service> — <period>

**Assumptions:** <traffic, users, retention, region — the drivers>

| Item | Unit | Quantity | Unit cost | Monthly |
|---|---|---|---|---|
| <resource> | <vCPU/GB/req/GB stored> | <n> | <price + source> | <amount> |

**Total:** <low>–<high> <currency>/month (mid: <value>)
**Cost drivers:** <top 2–3 items>
**Sensitivity:** <what doubles the bill>
**Unknowns:** <pricing needing quotes/verification>
```

## Rules

- **Assumptions first:** traffic, users, data volume, retention, region. Costs without assumptions are fiction — `<TODO>` when the user hasn't provided drivers.
- **Ranges, not points:** low/high with the mid-case labeled. State what moves the estimate between bounds.
- **Unit costs sourced:** list prices, calculators, or quotes with dates; never invented prices presented as current. Mark stale/assumed prices `<unverified>`.
- **Drivers ranked:** the top 2–3 line items usually dominate — name them and their sensitivity ("doubles if retention goes 30→90 days").
- **Ongoing vs one-time separated:** migration/setup vs monthly run cost. Include egress/transfer and support tiers when relevant — the classic surprise lines.
- Keep it to ~1 page. Link pricing pages/calculators instead of copying tables.
