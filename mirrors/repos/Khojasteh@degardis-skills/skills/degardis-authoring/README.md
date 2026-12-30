# Degardis Authoring

**Version:** `2.8.0` · **License:** [MIT](../../LICENSE) · [Changelog](CHANGELOG.md)

Turn a job you repeat into written instructions that an AI agent can follow, and check them before you share them.

## What Degardis Authoring does

Degardis Authoring is a skill for making skills. A skill is useful when you want the same kind of job done well every time, without explaining it again. You describe the job, and your agent writes the instructions for it. The job can come from any field, such as research, teaching, customer service, event planning, or software. Your agent can also review, improve, explain, and test skills.

Four words help on this page:

- **Degardis** is the tool that checks a skill and packages it.
- The **source** is the set of files you write and keep for your skill.
- The **bundle** is what Degardis makes from the source: a folder or ZIP that you can install.
- The **later agent** is the agent that will use your finished skill. It may be the same program, but it won't remember how the skill was written.

> [!CAUTION]
> A skill is guidance, not a guarantee. Review the source, generated bundle, evidence, and changes before you rely on them, especially for high-impact work. An agent can misunderstand or skip guidance, and this skill can have its own defects.

## Why writing a skill is hard

It looks easy: describe the job and list the steps. But the later agent has only what you wrote. It doesn't know what you meant or what you talked about while writing. Where you left something out, it guesses.

For example, a skill says "keep the report short" and also "list every problem". With twenty problems, the later agent can't do both. It has to pick one, and it may pick differently each time. Degardis Authoring helps your agent find problems like this before anyone uses the skill.

## What makes a good skill

This is what Degardis Authoring asks your agent to aim for.

### The later agent uses it at the right time

- **The skill is used for the right requests.** An agent chooses a skill from its short description. If the description is too wide, the skill is used for unrelated work. If it's too narrow, the skill is never used. Your agent writes it from the way people really ask.
- **Each rule arrives in time.** A Degardis skill is split into pages, and the later agent opens a page when it needs it. A rule doesn't help if it's on a page the agent never opens, or if it comes after the decision.
- **Pages stay short.** A page isn't opened for work it changes nothing about. Your agent shortens a long page by removing repeats or moving details, never by removing something the later agent needs.

### The later agent doesn't have to guess

- **Nothing important is missing.** Your agent lists every decision the job needs. This includes what to do when information is missing, which actions need permission, when to stop, and what "done" means. Then it checks that the skill covers each one.
- **Rules don't disagree.** If two rules can't both be followed, your agent corrects the skill. It doesn't leave the problem for the later agent.
- **A sentence has one meaning.** If a sentence can be read in two ways that lead to different actions, that's a defect.
- **Rules have reasons.** When the later agent knows why a rule exists, it can handle a case nobody wrote down.
- **Each rule is in one place.** Copies change separately and start to disagree.

### It's correct and useful beyond one example

- **Facts come from a reliable source, and stay true.** A skill is used long after it's written. A fact that will change, such as a price, doesn't go into it. The later agent gets the current value when it does the work.
- **It fits every use, not only your example.** Your request shows one use of the skill. Your agent also checks the work against a different use before it finishes.
- **It teaches careful habits.** Examples are asking before crossing a limit and keeping private material out of reports. Degardis Authoring has sixteen shared principles, which are rules against common mistakes. Your agent adds only those the skill needs. The [design principles guide](../../docs/design-principles.md) explains them.

### Changes don't break what worked

- **Your proposal sets the goal.** If you suggest a sentence, your agent takes it as the behavior you want. It may choose different words, and it tells you how and why. If you say that your exact words must stay, they stay, and your agent tells you about any problem they cause. Fixed text, such as a license, also stays as written.
- **The cause is fixed, not only the symptom.** Your agent finds what in the skill made the mistake possible, with evidence. It corrects that cause everywhere it can do harm.
- **Nothing disappears without your approval.** Each part of the skill that a change touches is kept, rewritten, merged, or moved. It's removed only if you agree.
- **A big cleanup needs a real reason.** "It would look cleaner" isn't enough, because every move can break something that worked.

Your agent takes every command and format rule from the version of Degardis it's using, not from memory.

## How it checks a skill

A skill is finished only when it passes four checks:

1. **Does it build?** The checks built into Degardis find no problem in the source.
2. **Is it complete?** Every decision the job needs is covered.
3. **Is it clear?** The later agent can decide what to do without guessing.
4. **Can it be found?** Each instruction is on the page where it's needed, before the decision it controls.

To answer these questions, your agent reads the finished skill as if it had never seen it before. It tries each kind of request and follows the pages, including when something goes wrong.

If you allow it, your agent can also run a blind trial. It gives the skill and an ordinary request to a new agent, but doesn't tell it what you expect it to do. This costs more, but it shows what an agent really does with the skill. Your agent doesn't rely on what the new agent says about itself. It looks at what that agent opened, did, and produced.

You can also ask for **review and repair rounds**. The agent that wrote a skill knows what it meant, so it can miss a mistake that a new reader sees. In each round, an agent that has never seen the skill reviews all of it. Your agent repairs the problems that are real, and another agent checks the repairs. The rounds end when a round leaves the instructions unchanged. Each round costs a full review and a smaller one, so your agent starts none until you ask.

## What you can ask for

Copy a request below and change it to fit your work. Your own words are fine. What matters is the result you ask for and what you allow.

### Make or improve a skill

**Create a new skill**

```text
Create a Degardis skill for reviewing research reports.
It should identify unsupported claims, examine whether conclusions follow from the evidence, distinguish confirmed problems from uncertainty, and recommend improvements without editing the report unless explicitly authorized.
```

This request says what the skill must do and what it must not do without permission. You don't have to write the rules yourself.

You get the source files, checked against the bundle they make. If you don't give the skill a name, the agent suggests some.

**Improve a skill you have**

```text
Review skills/meeting-minutes/ and revise it.
It sometimes records a suggestion as a decision, and it's used for interviews, which it isn't meant for.
```

The agent reviews the skill first. Then it changes only what the review supports and what you allowed.

**Review and repair until a new reader finds nothing to correct**

```text
Run review and repair rounds on skills/lesson-planning/.
You may use other agents for the reviews, for up to two rounds.
```

After each round, you learn which problems were real and what the repairs changed. You decide about any problem you want to leave as it is.

**Agree on a change before anyone edits**

```text
Plan how to extend skills/lesson-planning/ to cover online classes.
```

The agent asks you about the decisions that are yours. Then you get a plan with steps. Nothing is changed.

**Package a finished skill**

```text
Validate skills/report-review/ and package it as a ZIP in the output/ folder.
```

You get the ZIP and a code that identifies its exact contents. Later, you can use the code to check that a copy is the same.

### Understand or check a skill

These requests don't change the skill.

**Find problems in a skill**

```text
Review skills/customer-replies/ for defects.
```

You get a list of problems, each with its evidence and the place in the source that causes it.

**Understand a skill before you trust it**

```text
Describe this installed skill directory.
When would an agent use it, and what would it tell the agent to do?
```

This also works for skills that weren't made with Degardis.

**Learn from a session that went wrong**

```text
Here's the transcript of a session where the meeting-minutes skill left out two action items.
What does it show about the skill?
```

A transcript is the record of what you and the agent wrote and did.

**Test a skill with a new agent**

```text
Run a blind trial of skills/event-planning/: give a fresh agent the skill and ask it to plan a one-day workshop for 30 people.
You may start one agent for the trial.
```

You learn what the new agent did with the skill, and what that shows. If the trial can't answer a question, your agent says so.

**Get advice about your own skill**

```text
My report-review skill has a page of rules that only matter for financial reports.
Should that be a guide or a facet?
```

A facet is a page of extra knowledge for one kind of situation. You get a recommendation for your case, the reason, and what would change the answer. You can also ask which version number your skill should have, or what a result from Degardis means.

**Ask why skills are made this way**

```text
Why does Degardis put a guide's conditions beside its link instead of on the guide's own page?
```

A guide is a page that the later agent opens only when its conditions are true. You get an answer from Degardis's own manual and the reasons behind this skill's guidance.

> [!TIP]
> **To create or improve a skill, choose a capable AI model and give it plenty of room to reason.** This work asks the agent to keep many things consistent at once. A stronger setting takes more time and usage, so start with the default for lighter work, such as describing a skill. See [how to choose a model and its reasoning setting](../../docs/using-skills.md#choose-model-capability-and-reasoning-by-evidence).

## Get started

Download the latest packaged [Degardis Authoring skill][packaged-skill] as a ZIP. A skill is a set of instructions your agent may act on. Before you install any third-party skill, check its instructions and executable files, and make sure you trust where it came from.

Then follow the [installation guide][installation-guide] to put it where your agent can use it.

More help:

- [How to get good results](../../docs/using-skills.md) explains how to write a request.
- [Troubleshooting](../../docs/troubleshooting.md) helps when the agent doesn't use the skill or the result looks wrong.
- [Share a report](../../docs/feedback.md) if something still doesn't work.

[packaged-skill]: ../../../../releases/latest/download/degardis-authoring.zip
[installation-guide]: ../../docs/installation.md
