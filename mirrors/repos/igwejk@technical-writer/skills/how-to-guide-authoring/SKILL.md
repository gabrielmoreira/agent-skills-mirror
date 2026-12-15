---
name: how-to-guide-authoring
description: Create or revise a how-to guide that tells a practitioner who already knows the basics how to accomplish one specific task, with a goal-stating title, prerequisites, ordered steps and a way to verify the result. Use for new how-to guides, substantive rewrites and focused revisions after a product or procedure change. Not for teaching a newcomer through an exercise; use `tutorial-authoring`. Not for a procedure triggered by an alert or operational event; use `runbook-authoring`. Not for listing every option or setting; use `configuration-reference-authoring`.
---

# How-to guide authoring

Write for two readers: the practitioner who arrives with a goal and wants to reach it with the least reading, and the product team that owns the procedure and must keep it correct. The first should be able to confirm this is the right guide, complete the task and know it worked; the second should be able to retest each step against a named version.

## Establish the brief

Read the request and supplied material before outlining. Identify the task, the reader's assumed knowledge and starting state, the product and version, and how the reader will know the task succeeded. For a revision, identify the baseline: the published guide may differ from a draft or from the current release. Do not silently substitute one for the other. Commands, settings and interface labels must come from a tested run, product source or reference documentation; if none is available, request it. Ask only questions whose answers would materially change the procedure.

The user can supply as little as a task. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new guide, substantive rewrite, or focused revision]
Task the reader wants to accomplish:
Reader's assumed knowledge and starting state:
Product, version and environment:
Tested steps, or the source to derive them from:
How the reader confirms success:
For a revision: [what to change and what to preserve]
```

## Serve the reader's goal

1. **Name the goal in the title and scope it to one task.** Title the guide by what the reader will achieve, such as "Rotate the signing key" or "Export audit logs to object storage", not by a feature name. State in the first lines when to use the guide and when another applies. If the request covers several independent tasks, write several guides or one guide with clearly separated tasks.
2. **State prerequisites as checkable conditions.** List the permissions, versions, configuration and prior tasks required, each with a way to confirm it. Warn before any step that is destructive, irreversible, disruptive or billable, and say how to back up or undo where that is possible.
3. **Write steps that can be followed and verified.** Give one action per numbered step in the order performed, with exact commands, values and interface labels. After consequential steps, and at the end, say how to confirm the result: the output, status or behavior the reader should see. Never invent commands, flags or output; where they have not been verified against the stated version, insert `[VERIFY COMMAND]` or `[VERIFY OUTPUT]`.
4. **Include variants only where they are real.** Branch only when readers genuinely differ in a way that changes the steps, such as platform, deployment type or version, and make the condition explicit ("If you use the self-hosted edition"). Do not list alternatives the reader does not need to decide between; link to the reference for the full set of options.
5. **Do not teach.** Assume the basics and keep explanation to what the reader needs to make a correct decision within a step. Link to the conceptual guide for the why, the tutorial for beginners and the troubleshooting guide for failures beyond the common one.

## Write and revise

- Write in the second person and imperative mood. Use concrete subjects and verbs, short steps, fenced code blocks with a language tag and clearly marked values the reader must replace, such as `<bucket-name>`. Use a table only to compare real variants. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Revoke the token" leaves open which token and what stops working; "Revoke the deployment token for the staging project; deployments that use it will fail until you add the new token" makes it clear. Label sample names and values as examples.
- In a substantive rewrite, preserve steps that still work and warnings that still apply while removing teaching and unneeded options. In a focused revision, change the affected steps, prerequisites and verification, and any later step that depends on them; leave unrelated content intact.

## Review and deliver

Read the draft once as the practitioner: *Is this the guide for my task, can I do it from where I am, and how do I know it worked?* Then read it as the product team: *Which version was this tested against, which steps carry risk, and is every command and label real?* Resolve gaps in the text and keep verification placeholders visible.

Unless the user specifies another format, return only the complete how-to guide as Markdown source in one fenced `markdown` block. If the guide contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
