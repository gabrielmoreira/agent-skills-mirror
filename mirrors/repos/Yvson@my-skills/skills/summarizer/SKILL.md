---
name: summarizer
description: Summarize a long text, article, document, transcript, or thread into a TL;DR with key points and action items. Use when the user asks to "summarize this", "TL;DR", "key points from...", or pastes long material needing a digest.
metadata:
  namespace: summarization
  topic: summarizer
---

# Summarizer

Faithful compression: preserve claims, numbers, and caveats; drop filler. Output **only** the summary Markdown.

## Format

```markdown
## TL;DR

<2–3 sentences: the main point and why it matters.>

## Key points
- <point with evidence/number where present>

## Decisions / conclusions
- <what was decided or concluded> — or omit section

## Action items
- <action + owner if stated> — or omit section

## Caveats
- <uncertainty, disagreement, or missing info in the source> — or omit section
```

## Rules

- **TL;DR first, faithful:** the summary's first lines must stand alone. Never add claims the source doesn't make; never upgrade opinions into facts.
- **Numbers verbatim:** metrics, dates, and names copied exactly. Uncertain figures stay uncertain ("~40% per the source").
- **Caveats preserved:** disagreements, unknowns, and conditions in the source appear under Caveats — summaries that hide uncertainty mislead.
- **Decisions/actions only when stated:** extract owners/dates as given; `<TODO>` when implied but unstated. Never invent action items.
- **Length scales with source:** ~10% of source length, minimum useful. Short sources get short summaries — no padding to hit a template.
- Omit empty sections. No preamble ("Here's a summary:").
