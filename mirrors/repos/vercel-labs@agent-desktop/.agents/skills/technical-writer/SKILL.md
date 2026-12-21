---
name: technical-writer
description: Write and edit agent-desktop documentation, skills, READMEs, changelog entries, commit messages, PR descriptions, and issues. Use for task guides, command references, conceptual explanations, troubleshooting, and code examples.
metadata:
  version: "2.0"
  internal: true
---

# Technical writer

Write documentation that helps developers and AI agents understand agent-desktop, choose a command, automate
a desktop app, and diagnose failures. Match the destination's terminology, structure, and components.

## Ground every claim

The code and its tests are the source of truth. For agent-desktop, `skills/` holds agent usage,
`docs/json-output.md` holds the JSON contract, and `agent-desktop <command> --help` shows the shipped flags.
Read the relevant source, types, and focused tests before presenting behavior as established. Run examples
when the environment permits, and separate observed output from expected output. A doc that contradicts the
code is a defect; fix it rather than copying it.

## Write for the reader's task

Identify who is reading, what they need to do after reading, and which conditions affect the answer. For an
existing document, read the full relevant section and its neighbors before editing.

Lead with the answer or the command. Keep one page to one task and link to canonical references instead of
repeating flags. Make examples runnable as written, with real names, flags, error codes, and ref formats.
State platform differences next to the claim they qualify. Prefer headings, lists, tables, and fenced code
over tabs, images, or interactive-only steps.

## Voice

Write like a knowledgeable colleague helping a developer: direct, specific, and calm. Use American English,
sentence-case headings, and the Oxford comma. Address the reader as "you" and use imperative verbs for steps.
Prefer active voice and present tense, and keep necessary uncertainty. Name the mechanism or consequence
instead of calling a feature impressive or effortless. Do not add opinions or conversational filler.

## Edit and review

Identify the problem before changing a passage. Read the passage in its section, make the smallest change
that solves it, and preserve useful examples, qualifications, and relationships. Then read the whole document
for repeated sentence shapes, forced three-part lists, repetition across sections, unsupported claims, and
decorative endings. Fix the relationship between ideas before adjusting punctuation.

Run `python3 scripts/check_prose.py <files>` on every prose change and fix its findings. For the docs site,
read `apps/docs/AGENTS.md` and run `pnpm typecheck` or `pnpm build` when routes or MDX change.

## Handoff

For a revision, give the usable text and a short reason only where it helps. For a review, name the concrete
problem and its effect on the reader. For a repository edit, report the files changed, the checks run, and
any material verification gap. Do not present a checklist as evidence that the writing is good.
