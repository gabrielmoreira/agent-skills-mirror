---
name: faq-writer
description: Write an FAQ section (question/answer pairs) from docs, issues, or support questions about a project/feature. Use when the user asks for an "FAQ", "frequently asked questions", "common questions doc", or needs Q&A for users/developers.
metadata:
  namespace: docs
  topic: faq-writer
---

# FAQ Writer

Write questions users actually ask, answered in 2–4 sentences each. Output **only** the Markdown FAQ.

## Format

```markdown
## FAQ

### <Question phrased as users ask it>?

<Answer: direct first sentence, then the detail. Link docs/code where relevant.>

### <Question>?

<Answer.>
```

## Rules

- **Questions in the asker's words** ("How do I reset my password?"), not internal jargon ("Password recovery flow").
- **Answer first, detail second:** the first sentence fully answers; supporting detail, caveats, and links follow.
- **Ground answers in the actual product/code/docs.** Never invent features, limits, or policies — `<TODO>` placeholders for unknowns.
- **Group by theme** when there are 6+ questions (`## Getting started`, `## Billing`, …); otherwise one flat list ordered by frequency.
- **No duplicates:** merge near-identical questions into one entry that covers both phrasings.
- **Actionable answers:** include the exact steps, command, or link — not "contact support" unless that is genuinely the answer (then say where/how).
- Keep each answer ≤ ~4 sentences. Link deeper docs instead of expanding answers into manuals.
