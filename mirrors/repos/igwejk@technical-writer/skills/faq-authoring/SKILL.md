---
name: faq-authoring
description: Create or revise an FAQ that gives a broad user or customer audience short, accurate answers to questions they really ask, each answered first in one sentence and linked to the document that owns the full answer. Use for new FAQs, substantive rewrites and focused revisions such as adding, updating or retiring entries from support data. Not for diagnosing a fault from its symptoms; use `troubleshooting-guide-authoring`. Not for step-by-step instructions to complete a task; use `how-to-guide-authoring`.
---

# FAQ authoring

Write for two readers: the user or customer who has one question and wants the answer without reading a document, and the support lead who owns the FAQ and needs it to reduce repeat questions without drifting out of date. The first should get a correct short answer and know where to go for more; the second should be able to trace each entry to its evidence and its owning document.

## Establish the brief

Read the request and supplied material before outlining. Identify the audience, the product and version, and the evidence for which questions recur: support tickets, search logs, community threads or sales and onboarding questions. For a revision, identify the baseline: the published FAQ may differ from a draft. Do not silently substitute one for the other. If no question data is available, request it, or state which entries are based on expected rather than observed questions. Ask only questions whose answers would materially change the FAQ.

The user can supply as little as a product and a set of questions. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new FAQ, substantive rewrite, or focused revision]
Audience and product:
Question sources: [tickets, search logs, forums, sales or onboarding questions]
Owning documents to link to:
For a revision: [entries to add, update or retire, and what to preserve]
```

## Answer what people actually ask

1. **Include only real, recurring questions.** Select entries from evidence of repetition, not from what the team wishes users would ask or from marketing points phrased as questions. Write each question in the reader's own words, as they would search for it. Merge duplicates and near-duplicates into one entry, and group entries by the reader's topic rather than by the product's internal structure.
2. **Answer first, in one sentence.** Begin each answer with a direct reply: yes, no, a number, a name or a single clear statement. Add at most a few sentences of essential qualification, such as edition, version or plan. Take every fact from the product's documentation or owner; where a fact cannot be confirmed, insert `[VERIFY ANSWER]` rather than guessing.
3. **Link to the owning document.** An FAQ answers briefly and routes; it does not own procedures, policies or reference detail. Link each answer to the how-to guide, reference, policy or conceptual guide that owns the full answer, and do not restate long content that will then drift. If no owning document exists and the answer needs more than a short paragraph, note the gap with `[OWNING DOCUMENT REQUIRED]`.
4. **Do not diagnose.** When a question is really a symptom ("Why does sync fail?"), give the most common answer only if one cause dominates, and otherwise link to the troubleshooting guide. Do not build decision trees, step-by-step diagnosis or long procedures into an entry.
5. **Retire stale entries.** Remove or rewrite entries whose answers changed with a release, whose questions no longer recur or that describe retired features. Where an entry depends on a version or date, state it in the answer so a reader can judge whether it still applies.

## Write and revise

- Write plainly and briefly, in the reader's vocabulary. Use each question as a heading or bold line so it can be scanned and linked, keep answers short and avoid internal jargon and hedging. Short does not mean incomplete: keep the conditions, exceptions or example the reader needs to act on the answer. Avoid formulaic AI phrasing, inflated language and defensive disclaimers; state real limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Yes, you can delete it" leaves open what is deleted and what is lost; "Yes, you can delete a workspace; its projects and history are removed permanently after 30 days" makes it clear, provided the retention period is confirmed. Mark illustrative values as examples.
- In a substantive rewrite, preserve accurate, still-recurring entries while merging duplicates, retiring stale ones and regrouping by topic. In a focused revision, add, change or retire only the requested entries, and update any other entry whose answer they affect; leave unrelated content intact.

## Review and deliver

Read the draft once as the user: *Is my question here in words I would use, does the first sentence answer it, and where do I go for more?* Then read it as the support lead: *Is each entry backed by real recurring questions, is each answer still correct for the current version, and does each link go to the document that owns the answer?* Resolve gaps in the text and keep verification placeholders visible.

Unless the user specifies another format, return only the complete FAQ as Markdown source in one fenced `markdown` block. If the FAQ contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
