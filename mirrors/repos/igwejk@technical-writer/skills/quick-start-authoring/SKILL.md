---
name: quick-start-authoring
description: Create or revise a quick start that takes a first-time user by the shortest tested path to one working result, with minimum prerequisites, expected output at each checkpoint, a time budget, cleanup and a next step. Use for new quick starts, substantive rewrites and focused revisions after a version or interface change. Not for teaching concepts through a guided exercise; use `tutorial-authoring`. Not for orienting visitors to a repository; use `readme-authoring`.
---

# Quick start authoring

Write for two readers: the first-time user who wants to see the product work before investing further, and the product team that must keep the path working as releases change. The first should reach a confirmed result quickly and without detours; the second should be able to retest every step against a named version.

## Establish the brief

Read the request and supplied material before outlining. Identify the product and version, the single result the reader will reach, the starting environment and the time the path should take. For a revision, identify the baseline: the published quick start may differ from a draft or from the current release. Do not silently substitute one for the other. Commands, interfaces and output must come from a tested run, product source or reference documentation; if none is available, request it. Ask only questions whose answers would materially change the path.

The user can supply as little as a product and a result. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new quick start, substantive rewrite, or focused revision]
Product and version:
First working result the reader reaches:
Starting environment: [operating system, account, tools already assumed]
Tested commands and output, or the source to derive them from:
Time budget: [for example, under 10 minutes]
For a revision: [what to change and what to preserve]
```

## Design the shortest credible path

1. **Strip prerequisites to the minimum.** List only what this path needs: an account, a runtime version, an access token, a supported platform. State each as a checkable condition with a way to confirm it, and link to setup elsewhere rather than explaining it. If a prerequisite takes longer than the quick start itself, say so up front.
2. **Follow one happy path to one result.** Choose sensible defaults and offer no alternatives, options or configuration a first-time user does not need. Every step should move toward the stated result; remove steps that only demonstrate breadth. If the path cannot be made short, the result is too ambitious; choose a smaller one.
3. **Show what success looks like.** After each consequential step, show the expected output, state change or screen so the reader can confirm it worked before continuing. Take output from a real run, trimmed to the lines that matter with omissions marked. Never invent commands or output; where they have not been verified against the stated version, insert `[VERIFY COMMAND]` or `[VERIFY OUTPUT]`. For the most likely failure at a step, give the symptom and a one-line fix or link.
4. **State the time budget, clean up and point onward.** Give a realistic duration and any cost, including billable resources the path creates. End with how to remove what the reader created, then one or two next steps: a tutorial to understand what happened, or a how-to guide for a real task.

## Write and revise

- Write in the second person and imperative mood, one action per numbered step. Use concrete subjects and verbs and do not explain the design; one sentence of context is enough where a step would otherwise seem arbitrary. Put commands in fenced code blocks with a language tag, separate commands from their output and mark values the reader must replace, such as `<your-project-id>`. Short is not cryptic: remove filler and repetition, but name every value, prerequisite and expected result the reader needs to succeed. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Deploy the app" leaves open what is deployed, where and whether it costs money; "Deploy the sample container to a new project in your account; it runs within the free tier" makes it clear. Label sample data and names as examples.
- In a substantive rewrite, preserve steps and output that still match the product while removing detours and stale versions. In a focused revision, change the affected steps and every later step whose output changes as a result; leave unrelated content intact.

## Review and deliver

Read the draft once as the first-time user: *What do I need before I start, how long will this take, and how do I know each step worked?* Then read it as the product team: *Which version was this tested against, which steps break when the interface changes, and is every command and output real?* Resolve gaps in the text and keep verification placeholders visible.

Unless the user specifies another format, return only the complete quick start as Markdown source in one fenced `markdown` block. If the quick start contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
