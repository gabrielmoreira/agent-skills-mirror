---
name: troubleshooting-guide-authoring
description: Create or revise a troubleshooting guide that takes a support engineer, operator or administrator from an observable symptom to its cause and a verified fix, with likely causes, discriminating diagnostic checks, a decision tree, fixes and escalation criteria. Use for new guides, substantive rewrites and focused revisions. Not for a procedure that starts from a known alert or event; use `runbook-authoring`. Not for short answers to common questions; use `faq-authoring`. Not for explaining why one incident happened; use `root-cause-analysis-authoring`.
---

# Troubleshooting guide authoring

Write for two readers: the person facing the symptom, who needs to find the cause and fix it without making things worse, and the support lead or engineer who receives the cases this guide cannot resolve. The first should reach a verified fix or a clear decision to escalate; the second should receive a case that arrives with the right evidence already collected.

## Establish the brief

Read the request and supplied material before outlining. Identify the product, version and deployment type, the symptoms users actually report, the causes that have been confirmed, and the evidence behind them: support tickets, RCAs, logs or tested reproductions. For a revision, identify the intended baseline: the published guide may differ from an internal draft. Do not silently substitute one for the other. If an indispensable source, such as the case data behind cause frequency, is inaccessible, request its contents. Otherwise ask only questions whose answers would materially change the guide.

The user can supply as little as a symptom and a product. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new guide, substantive rewrite, or focused revision]
Product, version and deployment:
Symptoms as users describe them:
Known causes and their evidence:
Diagnostic tools and access the reader has:
Where unresolved cases go:
For a revision: [what to change and what to preserve]
```

## Reason from symptom to cause

1. **Start from what the reader can observe.** Describe each symptom in the words and messages the reader actually sees: the exact error text, the affected operation, when it happens and what still works. Separate symptoms that look alike but have different causes, and say what to check first to confirm the reader is in the right section. Do not start from an internal component name the reader cannot see.
2. **Order causes by likelihood and cost to check.** For each symptom, list the plausible causes and put first those that are common or quick and safe to rule out, such as configuration or credentials, before rare or expensive ones. Base likelihood on case data, RCAs or field experience and say which; where no data exists, do not claim frequency. Do not invent causes to make a list look complete.
3. **Use checks that discriminate between causes.** Each diagnostic check should tell the reader which cause is more or less likely, not merely confirm that something is wrong. State the exact check, where to run it, the result that points to each cause and what to do if the result is ambiguous. Never invent commands, log messages or settings; where one is unknown, insert `[COMMAND REQUIRED: what it must show]`. Arrange the checks as a decision tree or table when the path branches, so every branch ends in a fix or an escalation.
4. **Pair each cause with a fix and its verification.** Give the fix, any risk or side effect it carries, how to confirm the symptom has gone, and how to undo the fix if it makes things worse. Flag fixes that require elevated access, cause downtime or lose data before the step.
5. **Define when and how to escalate.** State the conditions that end self-service: all listed causes ruled out, a check that cannot be run, a fix that failed or a risk the reader is not authorized to take. Say where to escalate and exactly what data to include, such as versions, timestamps, check results and logs, so the receiving engineer does not repeat the diagnosis. Use `[ESCALATION CONTACT REQUIRED]` rather than inventing a team.

## Write and revise

- Write plainly for a reader who is mid-problem and may be frustrated. Use symptom headings that match what readers search for, numbered checks, exact messages and commands in code blocks, and tables or decision trees where paths branch. Keep each fix next to the cause it addresses. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. “Clear the cache” leaves open which cache, on which machine, and what is lost. “Delete the local package cache on the build agent; the next build re-downloads all dependencies and takes several minutes longer” makes each one clear. Mark sample errors and output as examples unless they were captured from the product.
- In a substantive rewrite, preserve confirmed causes, working checks and evidence-based ordering while correcting inaccuracies and improving structure. In a focused revision, add or change the requested symptoms, causes or fixes and update any directly affected decision paths; leave unrelated sections intact.

## Review and deliver

Read the draft once as the person facing the symptom: *Is this my problem, what do I check first, how do I tell which cause it is, and how do I know the fix worked?* Then read it as the escalation engineer: *When a case reaches me, will it already contain what I need, and has the reader been kept from making it worse?* Resolve gaps in the text. Check that every branch ends in a fix or an escalation, every check discriminates, and no cause, frequency, command or message has been invented.

Unless the user specifies another format, return only the complete troubleshooting guide as Markdown source in one fenced `markdown` block. If the guide contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
