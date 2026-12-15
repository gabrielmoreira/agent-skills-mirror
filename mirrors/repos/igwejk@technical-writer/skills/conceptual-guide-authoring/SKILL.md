---
name: conceptual-guide-authoring
description: Create or revise a conceptual guide (explainer) that gives a mixed technical audience an accurate mental model of how something works and why it is designed that way, covering terminology, relationships, rationale and limitations without instructions or advocacy. Use for new explainers, substantive rewrites and focused revisions after a design change. Not for arguing a position or recommending an approach; use `whitepaper-authoring`. Not for teaching through a hands-on exercise; use `tutorial-authoring`. Not for solution structure and design decisions for one system; use `architecture-guide-authoring`.
---

# Conceptual guide authoring

Write for two readers: the newcomer who needs a working mental model before using or discussing the subject, and the experienced practitioner who needs to reason about behavior the documentation does not spell out. The first should be able to explain the subject in their own words; the second should be able to predict how it behaves in a new situation and where it stops applying.

## Establish the brief

Read the request and supplied material before outlining. Identify the subject and its boundary, the readers' existing knowledge, the misconceptions they commonly bring and the product version or design the explanation describes. For a revision, identify the baseline: the published explainer may differ from a draft or from the current design. Do not silently substitute one for the other. Design documents, source code, specifications and subject-matter experts are the authorities for how the system works; if an indispensable one is inaccessible, request it. Ask only questions whose answers would materially change the explanation.

The user can supply as little as a subject. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new explainer, substantive rewrite, or focused revision]
Subject and its boundary:
Readers and what they already know:
Common misconceptions to correct:
Sources: [design documents, specifications, code, experts]
Version or design described:
For a revision: [what to change and what to preserve]
```

## Build the mental model

1. **Lead with a model the reader can reason with.** Open with the smallest accurate picture of how the subject works: its parts, what flows between them and what each is responsible for. Choose an analogy only if its mapping holds where it matters, and say where it breaks. A good model lets the reader answer a question the guide never asked.
2. **Fix the terminology.** Define each term once, where it is first needed, and use it consistently; do not alternate synonyms for variety. Distinguish terms readers commonly conflate and name the misconception directly. Match the product's own names, taken from its interface, code or reference.
3. **Explain relationships and behavior, not procedures.** Show how the parts interact: ordering, ownership, lifecycle, scope and what happens at boundaries or under failure. Use a diagram or table where structure is easier to see than to read. Leave steps out; link to the how-to guide or tutorial when the reader is ready to act.
4. **Say why the design is so, and where it stops.** Give the problem each important design choice solves and the trade-off it accepts, citing design documents or other authoritative sources rather than inferring intent. State limitations, known edge cases and situations the model does not cover. Separate what the system is designed to do from what a given deployment enables. Where the rationale is not documented, say so rather than inventing one.
5. **Explain without advocating.** Describe alternatives only to clarify the design, and do not recommend one approach over another or sell the product. If the reader needs a recommendation, that belongs in a white paper or best-practices guide.

## Write and revise

- Write like a knowledgeable colleague explaining at a whiteboard. Use concrete subjects and verbs, build from simple to detailed and use headings that track the reader's questions ("What happens when a node fails?"). Keep diagrams consistent with the terminology in the text. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "The cache is invalidated" leaves open which cache, by what and with what effect; "When a record changes, the write service deletes that record's entry from the regional cache, so the next read fetches it from the database" makes it clear. Mark illustrative scenarios and figures as such.
- In a substantive rewrite, preserve accurate explanations, diagrams and citations while correcting the model and its terminology. In a focused revision, change the affected explanation and every place the changed concept is relied on; leave unrelated content intact.

## Review and deliver

Read the draft once as the newcomer: *What is this, how do the parts fit together, and what do these terms mean?* Then read it as the experienced practitioner: *Why is it designed this way, what does it trade off, and where does this model stop being true?* Resolve gaps in the text. Remove instructions and advocacy, and check every claim about behavior and rationale against its source.

Unless the user specifies another format, return only the complete conceptual guide as Markdown source in one fenced `markdown` block, with supporting references in the guide. If the guide contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
