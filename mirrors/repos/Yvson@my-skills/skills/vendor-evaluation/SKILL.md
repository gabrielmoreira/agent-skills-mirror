---
name: vendor-evaluation
description: Evaluate vendors/tools/SaaS options (fit, cost, lock-in, support, exit plan) in a comparison table with a recommendation. Use when the user asks to "evaluate vendors", "compare X vs Y tools", "should we buy/build", or needs a procurement-style comparison.
metadata:
  namespace: vendors
  topic: vendor-evaluation
---

# Vendor Evaluation

Compare on total cost and exit cost, not sticker price. Output **only** the Markdown evaluation.

## Format

```markdown
## Evaluation: <need> — <YYYY-MM-DD>

| Criterion | <Vendor A> | <Vendor B> | <Build in-house> |
|---|---|---|---|
| Fit for <need> | <…> | <…> | <…> |
| Cost (year 1 / ongoing) | <…> | <…> | <…> |
| Lock-in & exit | <data export, APIs> | <…> | <…> |
| Support/SLA | <…> | <…> | <team capacity> |
| Risks | <…> | <…> | <…> |

**Recommendation:** <choice> — <why, tied to the top criteria>
**Exit plan:** <how we leave if it fails>
```

## Rules

- **Criteria from the need**, weighted by what matters (fit, cost, lock-in, support, compliance). Equal-weight everything = no evaluation.
- **Costs are total:** license + usage + migration + internal maintenance. Ranges with assumptions beat false-precision numbers; `<TODO: get quote>` when unknown — never invent prices.
- **Lock-in/exit is mandatory:** data export format, API completeness, contract terms. The exit plan is written *before* signing, not after regret.
- **Build option included** when realistic, with honest maintenance cost (it never ends).
- **Evidence labeled:** vendor claims vs tested vs assumed. Mark unverified claims `<unverified>`.
- No invented features, SLAs, or prices. Keep it to ~1–2 pages; link pricing/docs instead of copying.
