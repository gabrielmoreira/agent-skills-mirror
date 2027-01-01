# Page brief template and measurement method

## Page brief (copy one per page)

```
Page: <target URL>                Page type: <hub / guide / glossary / integration / use case / product / pricing>
Re-ask date: <one month after publish>
Title: <the phrase people search> | <brand>
H1: <plain sentence, 70 characters or fewer>
First question (H2): <the main intent, as the reader asks it>
Answer (2 to 4 sentences): <complete, quotable on its own>
Sections:
  1. <question or step>
  2. ...
Facts with sources:
  - <fact> | <source link or "first-party: method">
Schema: <type from the page types table, matching the visible text>
Funnel links: <product page> and <pricing page>
Not for: <jobs this page or product does not do>
```

## Measurement method

Fix the questions before you publish. Re-ask the same prompts each month so results compare.

- One fixed prompt set per question: the question as buyers type it, plus one variant.
- The same engines each month. Name them in the note.
- Record one label per answer:
  - **named**: the brand appears.
  - **named and linked**: the brand appears with a link to its page.
  - **wrong fact**: the brand appears with a false statement. Quote it.
  - **absent**: the brand does not appear.
- Run `answer_sources.py` on the new answers and lay both counts side by side. For a scored monthly run over many engines there is AI Visibility Analyst Agent
  (`ai-visibility-analyst-agent`).
- Never claim a lift from one month. Report counts per label and the change.
