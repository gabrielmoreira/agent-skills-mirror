---
name: readme-authoring
description: Create or revise a README that tells anyone arriving at a repository or project what it is, who it is for, how mature it is and where to start, with facts derived from the repository itself. Use for new READMEs, substantive rewrites and focused revisions such as updating status, installation or links. Not for a step-by-step walkthrough to a first working result; use `quick-start-authoring`. Not for teaching a skill through exercises; use `tutorial-authoring`.
---

# README authoring

Write for two readers: the visitor deciding in under a minute whether this project is relevant, and the user or contributor who has decided and needs the first credible step. The first should learn what the project does, for whom and how mature it is; the second should know how to install or run it and where the deeper documentation lives.

## Establish the brief

Read the repository before the request: manifest and lock files, build and task scripts, license file, release tags, CI configuration, existing documentation and contribution files. These are the sources of truth for names, versions, supported platforms and commands. For a revision, identify the baseline: the README on the default branch may differ from a draft in the request. Do not silently substitute one for the other. If the repository is not accessible, request its relevant files rather than writing from the description alone. Ask only questions whose answers would materially change the README, such as the intended audience or the project's support commitment.

The user can supply as little as a repository. This brief is available for reuse, not a questionnaire to impose:

```text
Create or revise: [new README, substantive rewrite, or focused revision]
Project or repository:
Who arrives here and what they want: [users, operators, contributors, evaluators]
Status and support commitment: [experimental, beta, stable, maintained, archived]
Existing documentation to link to:
For a revision: [what to change and what to preserve]
```

## Orient and route

1. **Say what it is and who it is for in the first lines.** Open with the project name and one or two sentences naming what it does, for whom and the problem it removes. A visitor should be able to stop after the first paragraph with a correct judgment of relevance. Do not let slogans or feature lists stand in for a definition; say what the project is not when visitors commonly mistake it for something else.
2. **State status and maturity honestly.** Say whether the project is experimental, in active development, stable, maintained only for fixes or archived, and what that means for someone depending on it. Name supported versions or platforms only when the repository or the maintainer confirms them. If the maintainer has not stated a support commitment, insert `[STATUS REQUIRED]` rather than implying one.
3. **Give the shortest credible first step.** Show the minimum needed to install, run or use the project once, with its real prerequisites. Take every command, package name, script and path from the repository: a `package.json` script, a `Makefile` target, a published package name. Never infer a command from the language or framework. Where a command cannot be confirmed from the repository, insert `[VERIFY COMMAND]` beside it. If reaching a first result takes more than a few steps, link to a quick start instead of absorbing it.
4. **Link outward instead of absorbing documentation.** A README orients and routes; it does not replace the tutorial, how-to guides, reference or changelog. Point to each by the question it answers ("Every configuration option is in the reference"). Include contribution, security reporting, support channels and license only when the repository has them, and take the license name from the license file, never from memory or a badge.

## Write and revise

- Write like a maintainer greeting a capable newcomer. Use concrete subjects and verbs, define project-specific terms on first use and omit marketing language. Use short sections with headings that match visitors' questions, fenced code blocks with a language tag for commands, and badges only when they report something true and current. Remove filler and repetition, but keep the context, conditions and examples the reader needs, and do not compress ideas into shorthand. Avoid formulaic AI phrasing, unnecessary hedging and defensive disclaimers; state real uncertainty and limitations plainly where they matter. Keep prose paragraphs on natural single lines.
- Check examples for ambiguity about the **object, action and consequence**. "Run `make setup`" leaves open what it installs and whether it changes the system; "`make setup` installs the development dependencies into `.venv`; it does not modify global packages" makes it clear. Mark illustrative output or configuration as such; never present invented output as what a command prints.
- In a substantive rewrite, preserve accurate commands, links and acknowledgements while removing stale or duplicated material. In a focused revision, change the requested sections and anything directly affected, such as a version mentioned elsewhere; leave unrelated content intact. Check that every link and path you keep still resolves in the repository.

## Review and deliver

Read the draft once as the visitor: *What is this, is it for me, and can I rely on it for my purpose?* Then read it as the new user or contributor: *What do I run first, what do I need beforehand, and where do I go next?* Resolve gaps in the text. Check every command, version, script and license statement against the repository, and keep placeholders visible where confirmation is missing.

Unless the user specifies another format, return only the complete README as Markdown source in one fenced `markdown` block. If the README contains its own code fences, use a longer outer fence. Do not include process notes, a change summary or a self-assessment.
