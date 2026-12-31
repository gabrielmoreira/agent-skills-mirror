---
name: design-principles
description: Establish, maintain, and apply a project's durable design principles — the small set of decision rules an agent uses to resolve tradeoffs without asking. Use when starting a project, when a decision keeps recurring, when two reasonable options conflict, or when the user says "what would we do here?" Also use before large refactors or architecture changes to check the change against the principles.
---

# Design Principles

Principles are the project's constitution: a short list of durable rules that
decide tradeoffs when no spec covers the case. They are what let an agent work
autonomously without re-asking the same class of question forever.

A principle is not a value statement ("we care about quality"). A principle is
a decision rule that picks a side: "When X conflicts with Y, we choose X,
because Z." If a principle never rules anything out, it is decoration — delete
it or sharpen it.

## Where principles live

Keep them in one canonical file the whole project can point at, in this order
of preference:

1. `PRINCIPLES.md` at the repo root
2. `docs/PRINCIPLES.md`
3. A `## Principles` section in `AGENTS.md` / `CLAUDE.md` (only if the list is
   short; head each principle `### P<n> — Name` there)

One file, one source of truth. Skills, prompts, and docs link to it; they do
not copy it. Copies drift.

## Creating principles from scratch

Do not invent principles in a vacuum. Mine them from evidence, then confirm
with the human:

1. **Read the project first.** README, recent commits/PRs, issues, existing
   docs, the code's actual shape. Note decisions that were made repeatedly.
2. **Interview for tradeoffs, not values.** Ask questions with two defensible
   answers, e.g.:
   - "Speed of shipping vs. correctness under edge cases — which loses?"
   - "One flexible abstraction vs. three concrete copies — which do we prefer?"
   - "Optimize for the maintainer reading this in a year, or for the user today?"
   - "What would make you reject an otherwise-working PR?"
   - "What have we already decided three times that we keep re-deciding?"
3. **Draft 5–9 principles.** Fewer than 5 rarely covers the real tradeoffs;
   more than 9 means nobody (human or agent) will hold them all in mind.
   Each principle gets: a stable ID and name, the rule, the tradeoff it
   resolves, and one concrete example of it deciding something.
4. **Stress-test each one.** For every principle, name a plausible proposal it
   would reject. If you cannot, rewrite it until you can.
5. **Get explicit sign-off.** Principles encode the human's judgment. Present
   the draft, let them edit, then write the file. Never silently install your
   own taste as project law.

Use `templates/PRINCIPLES.md` as the starting shape.

## Applying principles to a decision

When a task involves a tradeoff:

1. Load `PRINCIPLES.md` before proposing options, not after.
2. Name the principles that actually bear on this decision — usually 1–3.
   Citing all of them is citing none of them.
3. For each, state the specific choice it pushes toward and why.
4. If principles conflict with each other, say so explicitly, apply the
   higher-ranked one (order in the file = priority), and flag the tension for
   the human. Recurring conflicts mean a principle needs revising.
5. If no principle covers the case, that is a gap: make the call, note it as
   a candidate principle, and surface it at the end of the task.

## Maintaining principles

Principles are durable, not frozen.

- **Amend, don't accumulate.** When a principle stops deciding well, revise
  its wording or retire it; do not add a competing principle next to it.
- **Record why.** Every change gets a one-line note in the file's changelog:
  date, what changed, what evidence prompted it.
- **Evidence beats preference.** If `empirical-research` results repeatedly
  contradict a principle, the principle is wrong — propose the amendment with
  the evidence attached.
- **Human approves changes.** An agent may propose principle edits; it does
  not merge them unilaterally. This is the one file where autonomy stops.

## Stable IDs

Head every principle `## P<n> — Name`. An ID never changes and is never
reused, even after the principle is retired. Decisions and research notes
cite principles by ID, and the checker rejects a citation to an ID that is
not in the file, so a principle named after the decision was made does not
pass.

## Anti-patterns

- **Aspirational mush:** "Build delightful experiences." Decides nothing.
- **Process in disguise:** "Always write tests first." That is a workflow
  rule; it belongs in AGENTS.md, not here. Principles decide *what*, process
  decides *how*.
- **One principle per incident:** a list of 40 rules is a changelog, not a
  constitution. Generalize or drop.
- **Silent drift:** code that violates a principle without anyone updating
  either. Either the code is wrong or the principle is; resolve it openly.

## The checker

The checker is next to this file, at `scripts/elemental.py`. Run it with
the project directory as the argument:

```bash
python3 <this skill's directory>/scripts/elemental.py check <project dir>
```

It exits non-zero on structural errors. If it is missing or says it cannot
find the checker (the skill was copied by hand), say so in your reply and
carry on; do not claim the check passed.

## Checklist (copy into your task list)

- [ ] Loaded PRINCIPLES.md (or confirmed it doesn't exist yet)
- [ ] Named the 1–3 principles that bear on this decision
- [ ] Stated the specific choice each one pushes toward
- [ ] Flagged any principle conflict or gap instead of papering over it
- [ ] If principles were created/changed: human sign-off obtained
- [ ] Ran `scripts/elemental.py check`; no errors (or said the checker is missing)

## Required output

End any task that used this skill by naming, in your reply, each principle
that shaped a decision and the choice it changed — only principles you
actually read this session. If none applied, say so; that is a gap worth
recording. Cite each one by ID (`P2`). A reply that cites principles as
decoration has failed this skill.
