---
name: technical-writing
description: Use when writing, rewriting, or reviewing technical text for people, such as a docs page, README, runbook, RFC, or pull request description.
compatibility: Builds on the writing skill from the same plugin for base language.
---

# Technical writing

**Goal:** technical text a busy reader, maybe in a second language, gets right the first time.

A calling skill's rules win over these. The project's style guide wins over this skill. **Hard** rules hold unless breaking one is clearer; say why in the reply. **Defaults** bend for clarity or the kind of text.

1. Load the **writing** skill and follow it, with the rules here on top.
2. Read the project's style guide, word list, templates, and prose linter config. A controlled-language standard supplies every general word.
3. For a page, name the reader, what they know, and the page's one job, and follow its type in [references/pages.md](references/pages.md). A PR or commit follows the repo's format, and credits people only, never an AI tool.
4. Draft. Read [references/formatting.md](references/formatting.md) before formatting, and [references/procedures.md](references/procedures.md) before steps, warnings, or a runbook.
5. Check it against [references/words.md](references/words.md), and a page against [references/checklist.md](references/checklist.md). Count long sentences. Run the project's linter.
6. Run every command, procedure, and sample on the current version, and compare. Update or delete a page that describes something gone.

## Hard rules

- At most 20 words in an instruction, 25 elsewhere. One instruction per sentence. One topic per paragraph, six sentences at most.
- The condition or goal comes before the instruction: "To delete the cluster, run…".
- Full sentences, with articles. At most three nouns in a row.
- Active voice with the actor named, "you", imperative steps, simple present. A finite verb over an "-ing" form.
- Literal words only. Steps and warnings in full forms, with no courtesy or exclamation marks.
- One meaning and one capitalization per term. Spell out an abbreviation at first use.
- Describe the product as it ships today, in words that stay true after the next release.

## Defaults

- Contractions in guides, full forms in runbooks and safety text.
- Conditions stated positively. The noun in place of an unclear "it" or "this".
- "Must" for a requirement, "can" for an option, "should" for advice. In an RFC, RFC 2119 keywords in capitals, said once near the top.

When asked to review, run steps 2 to 6 and change nothing. Each finding gives the location, the rule in words, and the fix as rewritten text, hard rules first: `docs/deploy.md`, step 3, hard, one instruction per sentence: "Build the image and push it." → step 3 "Build the image." and step 4 "Push the image."

**Reply:** as the **writing** skill does, plus each hard rule broken and why, each sample you couldn't run, and each linter warning kept.
