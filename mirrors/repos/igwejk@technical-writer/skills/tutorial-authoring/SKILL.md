---
name: tutorial-authoring
description: Create or revise a tutorial that teaches a newcomer a skill by walking them through a sequenced, tested exercise in a safe environment, with a stated learning objective and a visible result at every step. Use for new tutorials, substantive rewrites and focused revisions after a product change. Not for the fastest path to a first working result; use `quick-start-authoring`. Not for a practitioner who already has a specific goal; use `how-to-guide-authoring`. Not for explaining how a system works without an exercise; use `conceptual-guide-authoring`.
---

# Tutorial authoring

Write for two readers: the learner who wants to become capable at something new, and the enablement lead who must know what the tutorial teaches and keep it working. The learner should finish having done something meaningful and able to repeat it; the enablement lead should be able to state the objective, test the exercise end to end and see where it breaks after a release.

## Establish the brief

Read the request and supplied material before outlining. Identify the learner's starting knowledge, the skill they should have at the end, the product and version, the environment they will work in and the expected duration. For a revision, identify the baseline: the published tutorial may differ from a draft or from the current release. Do not silently substitute one for the other. Commands, code and output must come from a tested run, product source or reference documentation; if none is available, request it. Ask only questions whose answers would materially change the exercise.

The user can supply as little as a skill to teach. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new tutorial, substantive rewrite, or focused revision]
Skill the learner will have at the end:
Learner's starting knowledge:
Product, version and environment:
Tested code and output, or the source to derive them from:
Expected duration:
For a revision: [what to change and what to preserve]
```

## Design the lesson

1. **Commit to one learning objective.** State what the learner will be able to do afterwards in observable terms ("you will be able to write and run a test that fails, then make it pass"), not what they will "understand". Choose one concrete project or artifact that exercises the objective and build it across the tutorial. Cut anything that does not serve the objective, however interesting.
2. **Provide a safe, reproducible environment.** Specify exact versions, starting files and sample data so every learner begins from the same state. Prefer a sandbox, local setup or disposable resources the learner can break without consequence; state any cost or account requirement up front. Never point a learner at production systems or real data.
3. **Make every step produce a visible result.** Each step should end with something the learner can see: output, a changed page, a passing or deliberately failing test. Show the expected result so they can confirm they are on track. Take code and output from a tested run of the whole sequence; where it has not been verified against the stated version, insert `[VERIFY COMMAND]` or `[VERIFY OUTPUT]`. Never invent output.
4. **Keep explanation minimal and deferred.** Give the learner just enough context to act with confidence: a sentence on what a step achieves, not the design behind it. Link to the conceptual guide for the why and to the reference for options. Offer no choices; one path chosen by the author removes decisions the learner cannot yet make.
5. **Make mistakes recoverable.** Anticipate where learners commonly go wrong, such as a typo, a skipped step or a wrong directory. Give the symptom and how to return to the last good state. Provide checkpoints, such as the complete file or a tagged branch, so a learner who is lost can resume rather than restart.

## Write and revise

- Write in the second person and a warm, direct voice, using "we" for shared work only if the tutorial does so consistently. Use numbered steps with one action each, fenced code blocks with a language tag, and clearly marked values the learner must replace. Open with what they will build and need, and close by confirming what they achieved and where to go next. Remove filler and repetition, but keep the context, conditions and examples the reader needs; explain terms and identifiers they may not know, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, inflated language, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Add the handler" leaves open which file, where and what changes; "Add this function to the end of `app.py`; the server now responds to `/hello`" makes it clear. Label sample names and data as examples.
- In a substantive rewrite, preserve exercises and checkpoints that still work while realigning the sequence to one objective. In a focused revision, change the affected steps and every later step, checkpoint and output that depends on them; leave unrelated content intact.

## Review and deliver

Read the draft once as the learner: *What will I be able to do at the end, can I see that each step worked, and how do I recover if I get lost?* Then read it as the enablement lead: *Is the objective met by the exercise, has the whole sequence been run on the stated version, and which steps break first when the product changes?* Resolve gaps in the text and keep verification placeholders visible.

Unless the user specifies another format, return only the complete tutorial as Markdown source in one fenced `markdown` block. If the tutorial contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
