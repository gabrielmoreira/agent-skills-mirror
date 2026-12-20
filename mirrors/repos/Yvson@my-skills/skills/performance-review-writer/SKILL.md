---
name: performance-review-writer
description: Draft a performance self-review (accomplishments with evidence, impact, growth areas, goals) from shipped work. Use when the user asks for a "performance review", "self-assessment", "review write-up", or needs accomplishments documented for evaluation.
metadata:
  namespace: career
  topic: performance-review-writer
---

# Performance Review Writer

Evidence-based self-assessment from real work (PRs, issues, metrics, session summaries). Output **only** the Markdown draft.

## Format

```markdown
## Self-review — <period>

### Accomplishments
- <outcome> — <evidence: PR/issue/metric> — <impact>

### Impact beyond the team
- <mentoring, docs, unblocking others — with evidence>

### Growth areas
- <skill/behavior + what I did about it + remaining gap>

### Goals for next period
- <goal> — <how success will be visible>
```

## Rules

- **Every accomplishment cites evidence:** PR/issue numbers, metrics, or named outcomes. "Worked hard on X" is not an accomplishment; "Shipped X (#123), cut errors 40%" is.
- **Impact over activity:** outcomes for users/business/team, not hours or ticket counts alone.
- **Growth areas are honest and paired with action:** name the gap, what was tried, what's next. Pure strengths lists read as evasive; pure weaknesses read as confessions — balance with evidence.
- **Goals are verifiable:** observable success criteria, not "be better at Y".
- **No invented metrics, titles, or feedback:** `<TODO>` placeholders for unknowns. Never fabricate praise quotes or numbers.
- Keep it to ~1 page. Tone: factual and confident, no groveling, no bragging without receipts.
